
import Match from "../models/matchModel.js";
import { addBall } from "../services/scoreService.js";
import Ball from "../models/ballModel.js";

const MATCH_ID = "demo";
const BALL_INTERVAL = 10000;

let simulatorTimer: ReturnType<typeof setTimeout> | null = null;
let isRunning = false;

// Weighted outcomes make the demo more realistic.
// Common outcomes appear more frequently than boundaries and wickets.
const outcomes = [
  { runs: 0, eventType: "normal" as const, weight: 25 },
  { runs: 1, eventType: "normal" as const, weight: 35 },
  { runs: 2, eventType: "normal" as const, weight: 15 },
  { runs: 3, eventType: "normal" as const, weight: 2 },
  { runs: 4, eventType: "four" as const, weight: 12 },
  { runs: 6, eventType: "six" as const, weight: 5 },
  { runs: 0, wickets: 1, eventType: "wicket" as const, weight: 4 },
  { runs: 0, extras: 1, eventType: "wide" as const, weight: 1 },
  { runs: 0, extras: 1, eventType: "no-ball" as const, weight: 1 },
];

const batters = [
  "Rohit Sharma",
  "Virat Kohli",
  "Shubman Gill",
  "Suryakumar Yadav",
  "Hardik Pandya",
  "Rishabh Pant",
  "KL Rahul",
  "Ravindra Jadeja",
  "Axar Patel",
  "Jasprit Bumrah",
  "Arshdeep Singh",
];

const bowlers = [
  "Mitchell Starc",
  "Pat Cummins",
  "Josh Hazlewood",
  "Adam Zampa",
  "Glenn Maxwell",
];

const getRandomOutcome = () => {
  const totalWeight = outcomes.reduce(
    (total, outcome) => total + outcome.weight,
    0
  );

  let random = Math.random() * totalWeight;

  for (const outcome of outcomes) {
    random -= outcome.weight;

    if (random < 0) {
      return outcome;
    }
  }

  return outcomes[0];
};

const getRandomPlayer = (players: string[]) => {
  return players[Math.floor(Math.random() * players.length)];
};

const resetDemoMatch = async () => {
  // Remove deliveries from the previous match
  await Ball.deleteMany({ matchId: MATCH_ID });

  // Reset the match for a fresh T20 game
  await Match.findOneAndUpdate(
    { matchId: MATCH_ID },
    {
      $set: {
        teamA: { name: "India", shortName: "IND" },
        teamB: { name: "Australia", shortName: "AUS" },
        venue: "Demo Cricket Stadium",
        format: "T20",
        status: "live",
        currentInnings: 1,
        battingTeam: "teamA",
        target: null,

        inningsScores: [
          {
            innings: 1,
            battingTeam: "teamA",
            runs: 0,
            wickets: 0,
            legalBalls: 0,
            overs: "0.0",
            completed: false,
          },
        ],

        score: {
          runs: 0,
          wickets: 0,
          overs: "0.0",
        },

        currentSeq: 0,
        result: null,
      },
    },
    {
      upsert: true,
      returnDocument: "after",
      setDefaultsOnInsert: true,
    }
  );

  console.log("New demo match initialized: India vs Australia");
};

const ensureDemoMatch = async () => {
  const match = await Match.findOne({ matchId: MATCH_ID });

  if (!match) {
    await resetDemoMatch();
    return;
  }

  if (match.status !== "live") {
    await resetDemoMatch();
  }
};

const generateBall = async () => {
  const match = await Match.findOne({ matchId: MATCH_ID });

  if (!match || match.status !== "live") {
    console.log("Demo match is not live. Stopping simulator.");
    stopMatchSimulator();
    return;
  }

  const outcome = getRandomOutcome();

  const isLegalDelivery =
    outcome.eventType !== "wide" &&
    outcome.eventType !== "no-ball";

const battingTeam =
  match.battingTeam === "teamA" ? match.teamA : match.teamB;

const bowlingTeam =
  match.battingTeam === "teamA" ? match.teamB : match.teamA;

if (!battingTeam || !bowlingTeam) {
  throw new Error("Match team information is missing");
}

  const batter = getRandomPlayer(batters);
  const bowler = getRandomPlayer(bowlers);

  try {
    const ball = await addBall({
      matchId: MATCH_ID,
      innings: match.currentInnings,
      batter,
      bowler,
      runs: outcome.runs,
      extras: "extras" in outcome ? outcome.extras : 0,
      wickets: "wickets" in outcome ? outcome.wickets : 0,
      eventType: outcome.eventType,
      isLegalDelivery,
      commentary: `${batter} faces ${bowler} of ${bowlingTeam.name}.`,
    });

    console.log(
      `Demo ball | Innings: ${ball.innings} | Seq: ${ball.seq} | ` +
      `Runs: ${ball.runs} | Event: ${ball.eventType} | ` +
      `Batting: ${battingTeam.name}`
    );

    const updatedMatch = await Match.findOne({
      matchId: MATCH_ID,
    });

if (updatedMatch?.status === "completed") {
  console.log("T20 match completed!");
  console.log("Match result:", updatedMatch.result);

  console.log("Restarting demo match in 5 seconds...");

  await new Promise((resolve) => setTimeout(resolve, 5000));

  await resetDemoMatch();

  console.log("New match started!");
}
  } catch (error) {
    console.error("Simulator ball generation failed:", error);
  }
};

const runSimulator = async () => {
  if (!isRunning) return;

  await generateBall();

  if (isRunning) {
    simulatorTimer = setTimeout(runSimulator, BALL_INTERVAL);
  }
};

export const startMatchSimulator = async () => {
  if (isRunning) {
    console.log("Match simulator is already running.");
    return;
  }

  try {
    await ensureDemoMatch();

    isRunning = true;

    console.log("Krikbuzz T20 demo simulator started.");

    await runSimulator();
  } catch (error) {
    isRunning = false;
    console.error("Unable to start match simulator:", error);
  }
};

export const stopMatchSimulator = () => {
  isRunning = false;

  if (simulatorTimer) {
    clearTimeout(simulatorTimer);
    simulatorTimer = null;
  }

  console.log("Krikbuzz demo match simulator stopped.");
};
