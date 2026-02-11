const fs = require("fs");
const fetch = require("node-fetch");

async function textToSpeech(text) {
  const url =
    "https://api.streamelements.com/kappa/v2/speech" +
    `?voice=Brian&text=${encodeURIComponent(text)}`;

  const res = await fetch(url);
  const buffer = await res.arrayBuffer();
  fs.writeFileSync("voice.mp3", Buffer.from(buffer));
}

module.exports = { textToSpeech };
