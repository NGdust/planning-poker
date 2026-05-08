# Planning Poker

Real-time agile estimation tool. Team members vote on task complexity (0–10 points) without seeing each other's votes. When everyone has voted, results are revealed and the average is shown.

## Requirements

- [Node.js](https://nodejs.org/) 18+

## Getting started

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## How to use

1. Open the app — a unique room code is generated automatically
2. Click **Copy link** and share it with your team
3. Everyone enters their name and joins the room
4. Vote by clicking a card (0–10) — votes are hidden until everyone has voted
5. Once all votes are in, results reveal automatically with the average score
6. Use **Reveal now** to force-reveal early, or **Reset** / **New round** to start over

## Custom port

```bash
PORT=8080 npm start
```
