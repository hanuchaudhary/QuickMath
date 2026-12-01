import type { ReactNode } from "react";
import { Stage } from "@/stageshow/kit/stage";
import { Count } from "@/stageshow/kit/motion";
import { Avatar } from "@/stageshow/kit/parts";
import type { Act } from "@/stageshow/kit/act";
import type { Rect } from "@/stageshow/kit/measure";
import type { Layout } from "@/stageshow/kit/looks";
import "./demo.css";

export type Score = { me: number; rival: number };

export const QM_TOKENS = {
  "--ss-canvas": "#161616",
  "--ss-surface": "#1c1c1c",
  "--ss-chrome": "#202020",
  "--ss-well": "#161616",
  "--ss-raised": "#2a2a2a",
  "--ss-line": "rgb(255 255 255 / 9%)",
  "--ss-line-faint": "rgb(255 255 255 / 5%)",
  "--ss-text-strong": "#f4f4f4",
  "--ss-text": "#b4b4b4",
  "--ss-text-faint": "#8a8a8a",
  "--ss-font": "Montserrat, system-ui, sans-serif",
  "--ss-radius-window": "16px",
};

export function DemoStage<S extends Score>({
  accent,
  initial,
  poster,
  script,
  timer,
  children,
  fill,
  className,
}: {
  accent: string;
  initial: S;
  poster: S;
  script: (a: Act<S>) => Promise<void>;
  timer: string;
  children: (state: S, rect: (name: string) => Rect, layout: Layout) => ReactNode;
  fill?: boolean;
  className?: string;
}) {
  return (
    <Stage
      width={400}
      height={272}
      compact={{ below: 380, width: 358, height: 272 }}
      initial={initial}
      poster={poster}
      script={script}
      play="loop"
      theme="dark"
      accent={accent}
      tokens={QM_TOKENS}
      fill={fill}
      cursor={{ at: { x: 340, y: 250 }, style: "arrow", ripple: true }}
      className={`qm-demo ${className ?? ""}`}
    >
      {(s, rect, layout) => (
        <div className="qm-demo__screen">
          <div className="qm-demo__hud">
            <span className="qm-demo__player">
              <Avatar name="You" size={26} tone="accent" />
              <Count className="qm-demo__score" value={s.me} style={{ color: accent }} />
            </span>
            <span className="qm-demo__timer">{timer}</span>
            <span className="qm-demo__player qm-demo__player--rival">
              <Count className="qm-demo__score" value={s.rival} />
              <Avatar name="Rival" size={26} />
            </span>
          </div>
          <div className="qm-demo__board">{children(s, rect, layout)}</div>
        </div>
      )}
    </Stage>
  );
}
