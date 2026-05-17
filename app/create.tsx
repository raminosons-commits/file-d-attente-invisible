import * as Location from "expo-location";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Button,
  Platform,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { supabase } from "../lib/supabase";

export default function CreateQueue() {
  const [name, setName] = useState("");
  const router = useRouter();

  const handleCreate = async () => {
    if (!name) return Alert.alert("Erreur", "Veuillez donner un nom.");

    let lat = 0,
      lon = 0;
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        let loc = await Location.getCurrentPositionAsync({});
        lat = loc.coords.latitude;
        lon = loc.coords.longitude;
      }
    } catch (e) {
      console.log("Position non disponible");
    }

    const { error } = await supabase.from("files_d'attente").insert([
      {
        nom: name, // Attention: correspond à la colonne 'nom' en SQL
        latitude: lat,
        longitude: lon,
      },
    ]);

    if (error) {
      Alert.alert("Erreur", error.message);
    } else {
      if (Platform.OS === "web") alert("Succès : File créée !");
      else Alert.alert("Succès", "File d'attente créée !");
      router.replace("/");
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        placeholder="Nom de l'établissement"
        value={name}
        onChangeText={setName}
        style={styles.input}
      />
      <Button title="Créer la file" onPress={handleCreate} color="#000" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  input: {
    borderBottomWidth: 1,
    borderColor: "#ccc",
    marginBottom: 30,
    padding: 10,
    fontSize: 16,
  },
});
