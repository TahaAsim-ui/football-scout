"use client";

import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
} from "recharts";

type Vector = {
  attackingOutput: number;
  creativity: number;
  ballProgression: number;
  defensiveWork: number;
  pressing: number;
  efficiency: number;
};

type Props = {
  vector: Vector;
  compareVector?: Vector;
  name?: string;
  compareName?: string;
};

const LABELS: { key: keyof Vector; label: string }[] = [
  { key: "attackingOutput", label: "Attack" },
  { key: "creativity", label: "Creativity" },
  { key: "ballProgression", label: "Progression" },
  { key: "defensiveWork", label: "Defence" },
  { key: "pressing", label: "Pressing" },
  { key: "efficiency", label: "Efficiency" },
];

export default function DnaRadar({ vector, compareVector, name = "Player", compareName }: Props) {
  const data = LABELS.map(({ key, label }) => ({
    subject: label,
    A: vector[key],
    B: compareVector ? compareVector[key] : undefined,
  }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={data}>
        <PolarGrid stroke="#3f3f46" />
        <PolarAngleAxis
          dataKey="subject"
          tick={{ fill: "#a1a1aa", fontSize: 11 }}
        />
        <Radar
          name={name}
          dataKey="A"
          stroke="#10b981"
          fill="#10b981"
          fillOpacity={0.25}
          strokeWidth={2}
        />
        {compareVector && (
          <Radar
            name={compareName ?? "Compare"}
            dataKey="B"
            stroke="#8b5cf6"
            fill="#8b5cf6"
            fillOpacity={0.2}
            strokeWidth={2}
          />
        )}
      </RadarChart>
    </ResponsiveContainer>
  );
}
