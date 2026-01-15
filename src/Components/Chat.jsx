import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "../supabase";
import "./Styles/Chat.css";
export default function Chat() {
  const { friend: friendId } = useParams();
  const [meId, setMeId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const [text, setText] = useState("");
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.auth.getUser();
      if (cancelled) return;

      if (error) {
        setErr(error.message || "Не удалось получить пользователя");
        setLoading(false);
        return;
      }
      setMeId(data?.user?.id ?? null);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!meId || !friendId) return; //не дергаем запросы раньше времени
    let cancelled = false;

    (async () => {
      setLoading(true);
      setErr(null);

      const { data, error } = await supabase
        .from("chat")
        .select("id, senderId, recipientId, content, created_at")
        .or(
          `and(senderId.eq.${meId},recipientId.eq.${friendId}),and(senderId.eq.${friendId},recipientId.eq.${meId})`
        )
        .order("created_at", { ascending: true });

      if (cancelled) return;

      if (error) {
        setErr(error.message || "Ошибка загрузки сообщений");
        setMessages([]); // не даём стать null
      } else {
        setMessages(data || []); // всегда массив
      }
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [meId, friendId]);

  if (err) {
    console.error(err);
  }
  function handleChange(e) {
    setText(e.target.value);
  }
  useEffect(() => {
    if (!meId || !friendId) return;

    const channel = supabase
      .channel(`chat:${meId}:${friendId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat" },
        (payload) => {
          const msg = payload.new;

          // фильтруем на клиенте: только сообщения этой пары
          const isOurs =
            (msg.senderId === meId && msg.recipientId === friendId) ||
            (msg.senderId === friendId && msg.recipientId === meId);

          if (!isOurs) return;

          setMessages((prev) => [...prev, msg]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [meId, friendId]);

  async function handleSumbit(e) {
    e.preventDefault();
    await supabase
      .from("chat")
      .insert({ senderId: meId, recipientId: friendId, content: text });
  }
  return (
    <div className="chat-wrap">
      <header className="chat-header">
        <h2>Диалог</h2>
      </header>
      <main className="chat-body">
        {messages.length === 0 && !loading && !err && (
          <div className="chat-empty">Пока нет сообщений</div>
        )}
        {err && <div className="chat-error">Ошибка: {err}</div>}
        {loading && <div className="chat-loading">Загрузка…</div>}
        {messages.map((m) => {
          const mine = m.senderId === meId; //true или false
          return (
            <div key={m.id} className={`msg-row ${mine ? "mine" : "theirs"}`}>
              {/* аватарка друга */}
              {!mine && (
                <div className="msg-avatar" aria-hidden>
                  {String(m.senderId).slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="msg-bubble">
                {/* само сообщение */}
                <div className="msg-content">{m.content}</div>
                <div className="msg-meta">{m.created_at}</div>
              </div>
              {mine && (
                <div className="msg-avatar mine" aria-hidden>
                  Я
                </div>
              )}
            </div>
          );
        })}
      </main>
      <div className="footer-send">
        <form onSubmit={handleSumbit}>
          <textarea onChange={handleChange}></textarea>
          <button type="submit">Отправить</button>
        </form>
      </div>
    </div>
  );
}

// // 4946d135-3116-4738-9371-22b0c7adb73f   sereja
// // 8272e3cc-e8a4-4231-95b6-df7421f2882d   serj
