import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../lib/supabase";

export default function Details() {
  const { id, name } = useLocalSearchParams();
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    getCurrentUser();
    fetchEntries();

    const channel = supabase
      .channel(`queue_${id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "queue_entries",
          filter: `queue_id=eq.${id}`,
        },
        () => fetchEntries(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  const getCurrentUser = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) setUserEmail(user.email ?? null);
  };

  const fetchEntries = async () => {
    const { data } = await supabase
      .from("queue_entries")
      .select("*")
      .eq("queue_id", id)
      .order("created_at", { ascending: true }); // On suit l'ordre d'arrivée
    if (data) setEntries(data);
    setLoading(false);
  };

  const joinQueue = async () => {
    if (!userEmail) return Alert.alert("Erreur", "Connectez-vous");
    const alreadyIn = entries.some((e) => e.user_email === userEmail);
    if (alreadyIn)
      return Alert.alert("Attention", "Vous êtes déjà dans cette file.");

    const { error } = await supabase.from("queue_entries").insert([
      {
        queue_id: id,
        user_name: userEmail.split("@")[0],
        user_email: userEmail,
      },
    ]);
    if (error) Alert.alert("Erreur", error.message);
  };

  const leaveQueue = async () => {
    const { error } = await supabase
      .from("queue_entries")
      .delete()
      .eq("queue_id", id)
      .eq("user_email", userEmail);

    if (!error) Alert.alert("Succès", "Vous avez quitté la file.");
  };

  // Fonction pour l'admin : faire passer le premier de la liste
  const callNext = async () => {
    if (entries.length === 0) return;
    const firstPersonId = entries[0].id;
    const { error } = await supabase
      .from("queue_entries")
      .delete()
      .eq("id", firstPersonId);
    if (error) Alert.alert("Erreur", "Impossible de valider le passage.");
  };

  const myPosition = entries.findIndex((e) => e.user_email === userEmail) + 1;

  if (loading) return <ActivityIndicator style={{ flex: 1 }} />;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{name}</Text>
        <Text style={styles.count}>{entries.length} personnes en attente</Text>
      </View>

      {myPosition > 0 ? (
        <View style={styles.myCard}>
          <Text style={styles.myPosText}>Votre Position</Text>
          <Text style={styles.myPosNumber}>{myPosition}</Text>
          <Text style={styles.waitTime}>
            ⏳ Attente estimée : {myPosition * 5} min
          </Text>
          <TouchableOpacity style={styles.leaveBtn} onPress={leaveQueue}>
            <Text style={styles.leaveBtnText}>Quitter la file</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={styles.joinBtn} onPress={joinQueue}>
          <Text style={styles.joinBtnText}>Rejoindre la file</Text>
        </TouchableOpacity>
      )}

      <View style={styles.listSection}>
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Liste dattente</Text>
          {/* Bouton visible par tout le monde pour le test, mais normalement réservé au gérant */}
          <TouchableOpacity onPress={callNext}>
            <Text style={styles.nextText}>Suivant ➔</Text>
          </TouchableOpacity>
        </View>

        <ScrollView>
          {entries.map((entry, index) => (
            <View
              key={entry.id}
              style={[styles.item, index === 0 && styles.firstItem]}
            >
              <Text style={styles.itemText}>
                {index + 1}. {entry.user_name}
              </Text>
              {index === 0 && (
                <Text style={styles.nowText}>ACTUELLEMENT REÇU</Text>
              )}
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA", padding: 20 },
  header: { marginTop: 40, marginBottom: 20 },
  title: { fontSize: 28, fontWeight: "bold", color: "#1A1C1E" },
  count: { fontSize: 16, color: "#666" },
  myCard: {
    backgroundColor: "#000",
    padding: 25,
    borderRadius: 20,
    alignItems: "center",
    marginBottom: 30,
  },
  myPosText: { color: "#AAA", fontSize: 14, marginBottom: 5 },
  myPosNumber: { color: "#FFF", fontSize: 60, fontWeight: "bold" },
  waitTime: { color: "#FFF", marginTop: 10, opacity: 0.8 },
  leaveBtn: { marginTop: 20, padding: 10 },
  leaveBtnText: { color: "#FF4444", fontWeight: "bold" },
  joinBtn: {
    backgroundColor: "#000",
    padding: 20,
    borderRadius: 15,
    alignItems: "center",
    marginBottom: 30,
  },
  joinBtnText: { color: "#FFF", fontSize: 18, fontWeight: "bold" },
  listSection: { flex: 1 },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  listTitle: { fontSize: 18, fontWeight: "bold" },
  nextText: { color: "#007AFF", fontWeight: "bold" },
  item: {
    backgroundColor: "#FFF",
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  firstItem: { borderColor: "#007AFF", borderWidth: 2 },
  itemText: { fontSize: 16, fontWeight: "500" },
  nowText: {
    fontSize: 10,
    color: "#007AFF",
    fontWeight: "bold",
    backgroundColor: "#E1EFFF",
    padding: 5,
    borderRadius: 5,
  },
});
