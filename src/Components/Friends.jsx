import { useEffect } from "react";
import { supabase } from "../supabase";
import { useState } from "react";
import "./Styles/Friends.css";

export default function Friends() {
  const [meId, setMeId] = useState("");
  const [friends, setFriends] = useState([]);

  //получаем наш id

  useEffect(() => {
    async function loadData() {
      const { data } = await supabase.auth.getUser();
      setMeId(data?.user?.id ?? null);
    }
    loadData();
  }, []);

  useEffect(() => {
    if (!meId) return;
    async function loadFriends() {
      const { data } = await supabase
        .from("friendship")
        .select("id, requester_id, addressee_id, status")
        .or(`requester_id.eq.${meId}, addressee_id.eq.${meId}`)
        .eq("status", true);

      setFriends(data);
    }
    loadFriends();
  }, []);

  return (
    <div className="friends-container">
      <div className="friends-header">
        <h1 className="friends-title">Список друзей</h1>
        <div className="friends-count">{friends.length} друзей</div>
      </div>
      <ul className="friends-list">
        {friends.map((friend) => (
          <li key={friend.id} className="friend-item">
            {friend.requester_id}
          </li>
        ))}
      </ul>
    </div>
  );
}
