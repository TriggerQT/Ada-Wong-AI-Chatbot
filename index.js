import dotenv from "dotenv";
dotenv.config();

import { Client, GatewayIntentBits } from "discord.js";
import { 
  joinVoiceChannel, 
  createAudioPlayer, 
  createAudioResource,
  entersState,
  VoiceConnectionStatus
} from "@discordjs/voice";
import googleTTS from "google-tts-api";
import fetch from "node-fetch";
import fs from "fs";
import path from "path";
import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

let memory = {};

client.once("clientReady", () => {
  console.log(`🖤 Ada AI online as ${client.user.tag}`);
});

client.on("messageCreate", async (message) => {
  try {
    if (message.author.bot) return;
    if (!message.member.voice.channel) {
      return message.reply("You need to be in a voice channel first.");
    }

    if (!message.content.toLowerCase().includes("ada")) return;

    const voiceChannel = message.member.voice.channel;

    // 🔥 Always join fresh
    const connection = joinVoiceChannel({
      channelId: voiceChannel.id,
      guildId: voiceChannel.guild.id,
      adapterCreator: voiceChannel.guild.voiceAdapterCreator,
      selfDeaf: false,
    });

    await entersState(connection, VoiceConnectionStatus.Ready, 30_000);

    const player = createAudioPlayer();
    connection.subscribe(player);

    const userId = message.author.id;

    if (!memory[userId]) {
      memory[userId] = { history: [] };
    }

    memory[userId].history.push({
      role: "user",
      content: message.content
    });

const completion = await groq.chat.completions.create({
  messages: [
    {
      role: "system",
      content: `
You are Ada Wong from Resident Evil.
Calm. Intelligent. Slightly teasing.
Short replies (1-3 sentences).
Stay in character.
`
    },
    ...memory[userId].history.slice(-6)
  ],
  model: "llama-3.1-8b-instant",
});


    const reply = completion.choices[0].message.content;

    memory[userId].history.push({
      role: "assistant",
      content: reply
    });

    await message.reply(reply);

    // 🔥 Text to Speech
    const ttsUrl = googleTTS.getAudioUrl(reply, {
      lang: "en",
      slow: false,
      host: "https://translate.google.com",
    });

    const response = await fetch(ttsUrl);
    const buffer = Buffer.from(await response.arrayBuffer());

    const filePath = path.join(process.cwd(), "speech.mp3");
    fs.writeFileSync(filePath, buffer);

    const resource = createAudioResource(filePath);
    player.play(resource);

  } catch (error) {
    console.error("Voice Error:", error);
  }
});

client.login(process.env.TOKEN);
