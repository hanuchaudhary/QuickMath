import { useEffect, useRef } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import type { RoomSnapshot } from "@quickmath/common";
import { AppShell } from "@/components/app-shell";
import { useGameSocket } from "@/hooks/useGameSocket";
import { getToken } from "@/lib/http";
import { AuthPage } from "@/pages/auth";
import { ArenaPage } from "@/pages/arena";
import { LandingPage } from "@/pages/landing";
import { MatchmakingPage } from "@/pages/matchmaking";
import { PlaygroundPage } from "@/pages/playground";
import { ProfilePage } from "@/pages/profile";
import { ResultsPage } from "@/pages/results";
import { useAuthStore } from "@/stores/auth.store";
import { useGameStore } from "@/stores/game.store";
import { playPath } from "@/lib/game-params";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CompetePage } from "./pages/compete";
import CreateRoomPage from "./pages/create";
import { JoinRoomPage } from "./pages/join";
import { ChallengePopover } from "./components/challange-popover";
import { toast, Toaster } from "sonner";
import { SoundEffects } from "@/components/ui/sound";
import { GameSounds } from "@/components/game-sounds";


function Protected() {
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  useGameSocket(Boolean(user));

  if (loading) {
    return <div className="grid min-h-dvh place-items-center text-white/40">Loading...</div>;
  }
  if (!user) return <Navigate to="/auth" replace />;
  return (
    <AppShell>
      <MatchNavigator />
      <ResumeDuelDialog />
      <Outlet />
    </AppShell>
  );
}

function roomPath(room: RoomSnapshot) {
  if (room.status === "PLAYING") return playPath(room.gameType, room.gameMode, room.id);
  if (room.status === "FINISHED") return playPath(room.gameType, room.gameMode, room.id, true);
  if (room.isPrivate) return `/compete/join?joinCode=${room.joinCode}`;
  return playPath(room.gameType, room.gameMode);
}

function MatchNavigator() {
  const room = useGameStore((s) => s.room);
  const pendingResume = useGameStore((s) => s.pendingResume);
  const navigate = useNavigate();
  const location = useLocation();
  const lastKey = useRef<string | null>(null);

  useEffect(() => {
    if (pendingResume) return;
    if (!room?.status) {
      lastKey.current = null;
      return;
    }

    const key = `${room.id}:${room.status}`;
    const previous = lastKey.current;
    lastKey.current = key;

    if (room.status !== "PLAYING" && previous === key) return;
    if (room.status === "FINISHED" && previous !== `${room.id}:PLAYING`) return;

    const path = roomPath(room);
    if (`${location.pathname}${location.search}` !== path) {
      navigate(path, { replace: true });
    }
  }, [location.pathname, location.search, navigate, pendingResume, room]);

  return null;
}

function GameNotifications() {
  const message = useGameStore((state) => state.message);
  const clearMessage = useGameStore((state) => state.clearMessage);

  useEffect(() => {
    if (!message) return;

    toast.error(message, {
      duration: 2000,
      id: message,
    });

    clearMessage();
  }, [message, clearMessage]);
  return null;
}

function ResumeDuelDialog() {
  const pendingResume = useGameStore((s) => s.pendingResume);
  const resumeMatch = useGameStore((s) => s.resumeMatch);
  const declineResume = useGameStore((s) => s.declineResume);

  return (
    <ConfirmDialog
      open={Boolean(pendingResume)}
      dismissible={false}
      eyebrow="STILL LIVE"
      title="DUEL ON PAUSE"
      body="You dropped mid-match. Jump back in, or tap out and hand the win to your rival."
      confirmLabel="Jump back in"
      cancelLabel="Tap out"
      onClose={() => { }}
      onCancel={declineResume}
      onConfirm={resumeMatch}
    />
  );
}

function OwnProfileRedirect() {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/auth" replace />;
  return <Navigate to={`/profile/${user.username}`} replace />;
}

function Boot() {
  const loadMe = useAuthStore((s) => s.loadMe);
  useEffect(() => {
    if (!getToken()) {
      useAuthStore.setState({ loading: false });
      return;
    }
    void loadMe();
  }, [loadMe]);
  return null;
}

export default function App() {
  return (
    <main className="relative">

      <SoundEffects>
      <BrowserRouter>
        <Boot />
        <GameSounds />
        <ChallengePopover />
        <GameNotifications />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route element={<Protected />}>
            <Route path="/arena" element={<ArenaPage />} />
            <Route path="/profile" element={<OwnProfileRedirect />} />
            <Route path="/profile/:username" element={<ProfilePage />} />
            <Route path="/play" element={<MatchmakingPage />} />
            <Route path="/play/:roomId" element={<PlaygroundPage />} />
            <Route path="/play/:roomId/results" element={<ResultsPage />} />
            <Route path="/compete" element={<CompetePage />} />
            <Route path="/compete/create" element={<CreateRoomPage />} />
            <Route path="/compete/join" element={<JoinRoomPage />} />
          </Route>
        </Routes>
        <Toaster toastOptions={{
          style: {
            backgroundColor: "var(--background)",
            color: "var(--text)",
            borderRadius: "20px",
            border: "1px solid var(--secondary)",
            borderBottom: "6px solid var(--secondary)",
            fontFamily: "var(--font-display)",
            fontSize: "16px",
            lineHeight: 1,
          },
          classNames: {
            closeButton: "size-6! bg-secondary! border-border! border-b-4! rounded-sm! text-white! stroke-4!",
          },
          closeButton: true,
        }}
        />
      </BrowserRouter>
      </SoundEffects>
    </main>
  );
}
