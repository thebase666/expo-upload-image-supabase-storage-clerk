import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useUser } from "@clerk/clerk-expo";

import { useSupabase } from "@/lib/supabase";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  const supabase = useSupabase();
  const { user } = useUser();

  const [localUri, setLocalUri] = useState<string | null>(null);
  const [publicUrl, setPublicUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handlePickAndUpload = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "no permission to upload image, please grant permission in settings",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        allowsMultipleSelection: false,
        quality: 0.8,
      });

      if (result.canceled) {
        return;
      }

      const asset = result.assets[0];
      setLocalUri(asset.uri);
      setUploading(true);
      const ext =
        asset.fileName?.split(".").pop() ?? asset.uri.split(".").pop() ?? "jpg";

      const fileName = `${
        user?.id ?? "anonymous"
      }/${Date.now().toString()}.${ext}`;

      const file = new File(asset.uri);
      const bytes = await file.bytes();

      const { error } = await supabase.storage
        .from("images3")
        .upload(fileName, bytes, {
          contentType: asset.mimeType ?? `image/${ext}`,
          upsert: false,
        });

      if (error) {
        throw error;
      }

      const { data } = supabase.storage.from("images3").getPublicUrl(fileName);
      setPublicUrl(data.publicUrl);
    } catch (error) {
      console.error("Error uploading image", error);
      const message = error instanceof Error ? error.message : "请稍后重试";
      Alert.alert("上传失败", message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.title}>（Supabase Storage）</Text>

        <TouchableOpacity
          style={styles.button}
          activeOpacity={0.85}
          onPress={handlePickAndUpload}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>选择并上传图片</Text>
          )}
        </TouchableOpacity>

        {localUri && (
          <View style={styles.previewContainer}>
            <Text style={styles.sectionTitle}>本地预览</Text>
            <Image source={{ uri: localUri }} style={styles.previewImage} />
          </View>
        )}

        {publicUrl && (
          <View style={styles.urlContainer}>
            <Text style={styles.sectionTitle}>公开 URL</Text>
            <Text style={styles.urlText}>{publicUrl}</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f4f7ff",
  },
  inner: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1e3a8a",
    marginBottom: 24,
  },
  button: {
    backgroundColor: "#2563eb",
    paddingVertical: 14,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#2563eb",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  previewContainer: {
    marginTop: 32,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 8,
  },
  previewImage: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 16,
    backgroundColor: "#e5e7eb",
  },
  urlContainer: {
    marginTop: 24,
  },
  urlText: {
    fontSize: 12,
    color: "#0f172a",
  },
});
