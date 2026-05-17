import * as Location from "expo-location";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../lib/supabase";

interface Queue {
  id: string;
  nom: string;
  latitude: number;
  longitude: number;
}

export default function Home() {
  const [queues, setQueues] = useState<Queue[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchQueues();
  }, []);

  const fetchQueues = async () => {
    setLoading(true);

    // Géolocalisation
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted" && Platform.OS !== "web") {
      Alert.alert("Permission refusée", "La géolocalisation est recommandée.");
    }

    // Récupération des données
    const { data, error } = await supabase
      .from("files_d'attente") // Nom de table unique
      .select("*");

    if (error) {
      console.error("Erreur Supabase:", error.message);
      if (Platform.OS === "web")
        console.log("Vérifiez vos politiques RLS sur Supabase");
    } else if (data) {
      setQueues(data as Queue[]);
    }
    setLoading(false);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Files à proximité</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#000" />
      ) : (
        <FlatList
          data={queues}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() =>
                router.push({
                  pathname: "/details",
                  params: { id: item.id, name: item.nom },
                })
              }
            >
              <View>
                <Text style={styles.queueName}>{item.nom}</Text>
                <Text style={styles.distance}>📍 Ouvert</Text>
              </View>
              <Text style={styles.arrow}>→</Text>
            </TouchableOpacity>
          )}
          onRefresh={fetchQueues}
          refreshing={loading}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Aucune file trouvée</Text>
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push("/create")}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#fff" },
  title: { fontSize: 28, fontWeight: "bold", marginBottom: 20, marginTop: 40 },
  card: {
    padding: 20,
    backgroundColor: "#f8f9fa",
    borderRadius: 15,
    marginBottom: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#eee",
  },
  queueName: { fontSize: 18, fontWeight: "700" },
  distance: { color: "#666", marginTop: 4 },
  arrow: { fontSize: 20, color: "#ccc" },
  fab: {
    position: "absolute",
    right: 25,
    bottom: 25,
    backgroundColor: "#000",
    width: 65,
    height: 65,
    borderRadius: 33,
    justifyContent: "center",
    alignItems: "center",
  },
  fabText: { color: "#fff", fontSize: 35 },
  emptyText: { textAlign: "center", marginTop: 50, color: "#999" },
});
