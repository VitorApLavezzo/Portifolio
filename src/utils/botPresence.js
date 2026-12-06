/* Where the simulated cursors are right now, in viewport pixels.
   BotCursors writes it every frame; DotField reads it so the bots push the
   hero grid around too. A plain module keeps the two components decoupled. */

let positions = [];

export const setBotPositions = (next) => {
  positions = next;
};

export const getBotPositions = () => positions;
