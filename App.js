import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { StatusBar } from "expo-status-bar";

const postsEndpoint = "https://jsonplaceholder.typicode.com/posts";

export default function App() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [createdPost, setCreatedPost] = useState(null);
  const [userFilter, setUserFilter] = useState("");
  const [form, setForm] = useState({
    title: "Post Wiktora",
    body: "To jest test wysylania JSON z aplikacji React Native Expo.",
    userId: "7"
  });

  const fetchPosts = async (signal) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(postsEndpoint, { signal });

      if (!response.ok) {
        throw new Error(`Blad HTTP przy pobieraniu: ${response.status}`);
      }

      const data = await response.json();
      setPosts(data);
    } catch (requestError) {
      if (requestError.name === "AbortError") return;
      setError(requestError.message || "Nie udalo sie pobrac postow.");
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchPosts(controller.signal);

    return () => controller.abort();
  }, []);

  const onRefresh = async () => {
    try {
      setRefreshing(true);
      setError("");

      const response = await fetch(postsEndpoint);

      if (!response.ok) {
        throw new Error(`Blad HTTP przy odswiezaniu: ${response.status}`);
      }

      const data = await response.json();
      setPosts(data);
    } catch (requestError) {
      setError(requestError.message || "Nie udalo sie odswiezyc listy.");
    } finally {
      setRefreshing(false);
    }
  };

  const updateField = (field, value) => {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
  };

  const createPost = async () => {
    const title = form.title.trim();
    const body = form.body.trim();
    const userId = Number(form.userId);

    setError("");
    setSuccess("");

    if (!title || !body || !form.userId.trim()) {
      setError("Uzupelnij title, body i userId przed wyslaniem.");
      return;
    }

    if (!Number.isInteger(userId) || userId <= 0) {
      setError("userId musi byc dodatnia liczba calkowita.");
      return;
    }

    try {
      setPosting(true);

      const response = await fetch(postsEndpoint, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          title,
          body,
          userId
        })
      });

      if (!response.ok) {
        throw new Error(`Blad HTTP przy zapisie: ${response.status}`);
      }

      const data = await response.json();
      setCreatedPost(data);
      setPosts((currentPosts) => [data, ...currentPosts]);
      setForm({ title: "", body: "", userId: "" });
      setSuccess("Post zostal wyslany, a formularz wyczyszczony.");
    } catch (requestError) {
      setError(requestError.message || "Nie udalo sie wyslac posta.");
    } finally {
      setPosting(false);
    }
  };

  const filteredPosts = useMemo(() => {
    const trimmedFilter = userFilter.trim();

    if (!trimmedFilter) return posts;

    return posts.filter((post) => String(post.userId) === trimmedFilter);
  }, [posts, userFilter]);

  const renderPost = ({ item }) => <PostCard post={item} />;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <FlatList
        data={filteredPosts}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderPost}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <Text style={styles.kicker}>Zadanie 3</Text>
              <Text style={styles.title}>REST API / posts</Text>
              <Text style={styles.subtitle}>
                Autor: Wiktor Gałązka
              </Text>
              <Text style={styles.description}>
                Aplikacja pobiera dane metoda GET, wyswietla je przez FlatList i wysyla nowy post metoda POST.
              </Text>
            </View>

            <View style={styles.panel}>
              <View style={styles.panelHeader}>
                <View style={styles.panelText}>
                  <Text style={styles.panelTitle}>Pobieranie danych</Text>
                  <Text style={styles.endpoint}>GET {postsEndpoint}</Text>
                </View>
                <Pressable
                  onPress={() => fetchPosts()}
                  disabled={loading}
                  style={[styles.smallButton, loading && styles.buttonDisabled]}
                >
                  <Text style={styles.smallButtonText}>Odswiez</Text>
                </Pressable>
              </View>

              {loading ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator color="#126c73" />
                  <Text style={styles.loadingText}>Ladowanie danych...</Text>
                </View>
              ) : (
                <Text style={styles.counter}>
                  Widoczne rekordy: {filteredPosts.length}
                </Text>
              )}

              <TextInput
                value={userFilter}
                onChangeText={setUserFilter}
                placeholder="Rozszerzenie: filtruj po userId"
                keyboardType="numeric"
                placeholderTextColor="#667085"
                style={styles.input}
              />
            </View>

            <View style={styles.panel}>
              <Text style={styles.panelTitle}>Nowy post</Text>
              <Text style={styles.endpoint}>POST {postsEndpoint}</Text>

              <LabeledInput
                label="title"
                value={form.title}
                onChangeText={(text) => updateField("title", text)}
              />
              <LabeledInput
                label="body"
                value={form.body}
                onChangeText={(text) => updateField("body", text)}
                multiline
              />
              <LabeledInput
                label="userId"
                value={form.userId}
                onChangeText={(text) => updateField("userId", text)}
                keyboardType="numeric"
              />

              <Pressable
                onPress={createPost}
                disabled={posting}
                style={[styles.submitButton, posting && styles.buttonDisabled]}
              >
                <Text style={styles.submitButtonText}>
                  {posting ? "Wysylanie..." : "Wyslij"}
                </Text>
              </Pressable>

              {error ? <MessageBox type="error" text={error} /> : null}
              {success ? <MessageBox type="success" text={success} /> : null}

              {createdPost ? (
                <View style={styles.responseBox}>
                  <Text style={styles.responseTitle}>Odpowiedz serwera</Text>
                  <Text style={styles.responseMeta}>
                    id: {createdPost.id} | userId: {createdPost.userId}
                  </Text>
                  <Text style={styles.responseText}>{createdPost.title}</Text>
                  <Text style={styles.responseText}>{createdPost.body}</Text>
                </View>
              ) : null}
            </View>

            <Text style={styles.listTitle}>Lista postow</Text>
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Brak danych</Text>
              <Text style={styles.emptyText}>
                Zmien filtr userId albo sprobuj odswiezyc liste.
              </Text>
            </View>
          ) : null
        }
        contentContainerStyle={styles.listContent}
      />
    </SafeAreaView>
  );
}

function LabeledInput({ label, multiline = false, ...inputProps }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#667085"
        multiline={multiline}
        style={[styles.input, multiline && styles.textArea]}
        {...inputProps}
      />
    </View>
  );
}

function MessageBox({ type, text }) {
  const isError = type === "error";

  return (
    <View style={[styles.messageBox, isError ? styles.errorBox : styles.successBox]}>
      <Text style={[styles.messageText, isError ? styles.errorText : styles.successText]}>
        {text}
      </Text>
    </View>
  );
}

function PostCard({ post }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.postId}>#{post.id}</Text>
        <Text style={styles.userId}>userId: {post.userId}</Text>
      </View>
      <Text style={styles.postTitle}>{post.title}</Text>
      <Text style={styles.postBody}>{post.body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f4f7fb"
  },
  listContent: {
    padding: 16,
    paddingTop: 44,
    paddingBottom: 28
  },
  header: {
    marginBottom: 16
  },
  kicker: {
    color: "#126c73",
    fontSize: 13,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  title: {
    marginTop: 4,
    color: "#162033",
    fontSize: 30,
    fontWeight: "800"
  },
  subtitle: {
    marginTop: 6,
    color: "#344054",
    fontSize: 15,
    fontWeight: "800"
  },
  description: {
    marginTop: 8,
    color: "#667085",
    fontSize: 15,
    lineHeight: 21
  },
  panel: {
    marginBottom: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#d7deea",
    borderRadius: 8,
    backgroundColor: "#ffffff"
  },
  panelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },
  panelText: {
    flex: 1
  },
  panelTitle: {
    color: "#162033",
    fontSize: 19,
    fontWeight: "800",
    marginBottom: 6
  },
  endpoint: {
    color: "#667085",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 12
  },
  smallButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 42,
    minWidth: 88,
    borderRadius: 8,
    backgroundColor: "#126c73",
    paddingHorizontal: 12
  },
  smallButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "800"
  },
  buttonDisabled: {
    backgroundColor: "#98a2b3"
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 34
  },
  loadingText: {
    color: "#667085",
    fontSize: 14,
    fontWeight: "700"
  },
  counter: {
    color: "#162033",
    fontSize: 15,
    fontWeight: "800"
  },
  field: {
    marginBottom: 11
  },
  label: {
    color: "#667085",
    marginBottom: 6,
    fontSize: 13,
    fontWeight: "800"
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: "#d7deea",
    borderRadius: 8,
    backgroundColor: "#ffffff",
    color: "#162033",
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15
  },
  textArea: {
    minHeight: 98,
    textAlignVertical: "top"
  },
  submitButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    borderRadius: 8,
    backgroundColor: "#126c73",
    marginTop: 2
  },
  submitButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "800"
  },
  messageBox: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginTop: 12
  },
  errorBox: {
    borderColor: "#b42318",
    backgroundColor: "#fff1f0"
  },
  successBox: {
    borderColor: "#247a45",
    backgroundColor: "#edf9f1"
  },
  messageText: {
    fontSize: 14,
    fontWeight: "800"
  },
  errorText: {
    color: "#b42318"
  },
  successText: {
    color: "#247a45"
  },
  responseBox: {
    marginTop: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#d7deea",
    borderRadius: 8,
    backgroundColor: "#e8edf5"
  },
  responseTitle: {
    color: "#162033",
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 6
  },
  responseMeta: {
    color: "#667085",
    fontSize: 13,
    fontWeight: "700"
  },
  responseText: {
    color: "#162033",
    marginTop: 5,
    fontSize: 13,
    lineHeight: 18
  },
  listTitle: {
    color: "#162033",
    marginTop: 2,
    marginBottom: 12,
    fontSize: 20,
    fontWeight: "800"
  },
  separator: {
    height: 12
  },
  card: {
    padding: 16,
    borderWidth: 1,
    borderColor: "#d7deea",
    borderRadius: 8,
    backgroundColor: "#ffffff"
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },
  postId: {
    color: "#126c73",
    fontSize: 14,
    fontWeight: "900"
  },
  userId: {
    color: "#667085",
    fontSize: 13,
    fontWeight: "700"
  },
  postTitle: {
    color: "#162033",
    marginTop: 12,
    fontSize: 18,
    fontWeight: "800"
  },
  postBody: {
    color: "#667085",
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20
  },
  emptyBox: {
    alignItems: "center",
    padding: 20,
    borderWidth: 1,
    borderColor: "#d7deea",
    borderRadius: 8,
    backgroundColor: "#ffffff"
  },
  emptyTitle: {
    color: "#162033",
    fontSize: 17,
    fontWeight: "800"
  },
  emptyText: {
    color: "#667085",
    marginTop: 6,
    fontSize: 14,
    textAlign: "center"
  }
});
