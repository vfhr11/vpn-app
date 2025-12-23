import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  FlatList,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface LogItem {
  id: string;
  text: string;
}

interface Server {
  id: string;
  label: string;
  ping: number;
}

const SERVERS: Server[] = [
  { id: "us", label: "United States 🇺🇸", ping: 48 },
  { id: "uk", label: "United Kingdom 🇬🇧", ping: 72 },
  { id: "de", label: "Germany 🇩🇪", ping: 60 },
  { id: "jp", label: "Japan 🇯🇵", ping: 120 },
  { id: "ru", label: "Russia 🇷🇺", ping: 200 },
];

export default function App() {
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [selectedServer, setSelectedServer] = useState<Server>(SERVERS[0]);
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (connected) {
      startPulse();
    } else {
      stopPulse();
    }
  }, [connected]);

  const startPulse = () => {
    pulse.setValue(0);
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1200,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const stopPulse = () => {
    pulse.stopAnimation();
    pulse.setValue(0);
  };

  const pushLog = (text: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev: LogItem[]) => [
      { id: Date.now().toString(), text: `${timestamp} — ${text}` },
      ...prev,
    ].slice(0, 50));
  };

  const handleToggle = () => {
    if (connecting) return;

    if (!connected) {
      setConnecting(true);
      pushLog(`Старт подключения к ${selectedServer.label}`);
      setTimeout(() => {
        const failChance = selectedServer.ping > 150 ? 0.35 : 0.08;
        const didFail = Math.random() < failChance;
        if (didFail) {
          pushLog(`Ошибка: не удалось установить соединение с ${selectedServer.label}`);
          setConnecting(false);
          setConnected(false);
        } else {
          pushLog(`Соединение установлено с ${selectedServer.label} (ping ${selectedServer.ping} ms)`);
          setConnecting(false);
          setConnected(true);
        }
      }, 1600 + Math.random() * 1200);
    } else {
      pushLog(`Отключение от ${selectedServer.label}`);
      setConnected(false);
    }
  };

  const renderLog = ({ item }: { item: LogItem }) => (
    <View style={styles.logRow}>
      <Text style={styles.logText}>{item.text}</Text>
    </View>
  );

  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] });
  const pulseOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0.12] });

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle={Platform.OS === "ios" ? "dark-content" : "light-content"} />
      <View style={styles.header}>
        <Text style={styles.title}>VPN </Text>
      </View>
      <View style={styles.main}>
        <View style={styles.center}>
          <Animated.View style={[styles.pulse, { transform: [{ scale: pulseScale }], opacity: pulseOpacity }]} />
          <View style={[styles.statusCircle, connected ? styles.statusConnected : styles.statusIdle]}>
            <Text style={styles.statusText}>{connecting ? "Connecting..." : connected ? "Connected" : "Disconnected"}</Text>
          </View>
          <Text style={styles.serverLabel}>{selectedServer.label}</Text>
          <TouchableOpacity
            style={[styles.connectButton, connected ? styles.disconnectButton : styles.connectButtonPrimary]}
            onPress={handleToggle}
            activeOpacity={0.85}
          >
            <Text style={styles.connectButtonText}>{connecting ? "..." : connected ? "DISCONNECT" : "CONNECT"}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.switchServerBtn} onPress={() => setModalVisible(true)}>
            <Text style={styles.switchServerText}>Choose server</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.logsBox}>
          <View style={styles.logsHeader}>
            <Text style={styles.logsTitle}>Activity</Text>
            <TouchableOpacity onPress={() => setLogs([])}>
              <Text style={styles.clearText}>Clear</Text>
            </TouchableOpacity>
          </View>
          {logs.length === 0 ? (
            <View style={styles.emptyLogs}>
              <Text style={styles.emptyLogsText}>Здесь будут события подключения</Text>
            </View>
          ) : (
            <FlatList<LogItem> data={logs} renderItem={renderLog} keyExtractor={(item) => item.id} />
          )}
        </View>
      </View>
      <Modal animationType="slide" visible={modalVisible} transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Выбрать сервер</Text>
            {SERVERS.map((s) => (
              <Pressable
                key={s.id}
                style={[styles.serverRow, s.id === selectedServer.id ? styles.serverRowActive : null]}
                onPress={() => {
                  setSelectedServer(s);
                  pushLog(`Выбран сервер ${s.label}`);
                  setModalVisible(false);
                }}
              >
                <Text style={styles.serverText}>{s.label}</Text>
                <Text style={styles.serverPing}>{s.ping} ms</Text>
              </Pressable>
            ))}
            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.modalClose}>
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0F172A" },
  header: { padding: 20, paddingTop: 28 },
  title: { color: "#FFFFFF", fontSize: 28, fontWeight: "700" },
  subtitle: { color: "#94A3B8", fontSize: 13, marginTop: 6 },
  main: { flex: 1, padding: 20 },
  center: { alignItems: "center", marginTop: 6 },
  pulse: { position: "absolute", width: 220, height: 220, borderRadius: 110, backgroundColor: "#10B981" },
  statusCircle: { width: 160, height: 160, borderRadius: 80, alignItems: "center", justifyContent: "center", zIndex: 2, shadowColor: "#000", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.25, shadowRadius: 18, elevation: 6, backgroundColor: "#0B1220" },
  statusConnected: { backgroundColor: "#064E3B" },
  statusIdle: { backgroundColor: "#071124" },
  statusText: { color: "#ECFEFF", fontWeight: "700", fontSize: 16 },
  serverLabel: { color: "#E2E8F0", marginTop: 12, fontSize: 16, fontWeight: "600" },
  connectButton: { marginTop: 18, paddingVertical: 14, paddingHorizontal: 38, borderRadius: 40, alignItems: "center" },
  connectButtonPrimary: { backgroundColor: "#06B6D4" },
  disconnectButton: { backgroundColor: "#EF4444" },
  connectButtonText: { color: "#021124", fontWeight: "800", letterSpacing: 1 },
  switchServerBtn: { marginTop: 12, paddingVertical: 8, paddingHorizontal: 14 },
  switchServerText: { color: "#94A3B8", fontSize: 14 },
  logsBox: { flex: 1, marginTop: 28, backgroundColor: "#071124", borderRadius: 14, padding: 12 },
  logsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  logsTitle: { color: "#E2E8F0", fontWeight: "700" },
  clearText: { color: "#94A3B8", fontSize: 13 },
  emptyLogs: { padding: 18, alignItems: "center" },
  emptyLogsText: { color: "#64748B" },
  logRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#08233A" },
  logText: { color: "#CBD5E1", fontSize: 13 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(2,6,23,0.6)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: "#0B1220", padding: 18, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  modalTitle: { color: "#E2E8F0", fontSize: 16, fontWeight: "700", marginBottom: 12 },
  serverRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 12, paddingHorizontal: 10, borderRadius: 10 },
  serverRowActive: { backgroundColor: "#072033" },
  serverText: { color: "#E2E8F0", fontWeight: "600" },
  serverPing: { color: "#94A3B8", fontSize: 13 },
  modalClose: { marginTop: 12, alignItems: "center", paddingVertical: 12 },
  modalCloseText: { color: "#06B6D4", fontWeight: "700" },
});