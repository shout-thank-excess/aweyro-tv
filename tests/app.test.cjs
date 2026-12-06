const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
const htmlSource = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const styleSource = fs.readFileSync(path.join(__dirname, "..", "styles.css"), "utf8");
const buildSource = fs.readFileSync(path.join(__dirname, "..", "scripts/build-frontend.cjs"), "utf8");
const privacySource = fs.readFileSync(path.join(__dirname, "..", "PRIVACY.md"), "utf8");
const appConfig = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "src-tauri/tauri.conf.json"), "utf8"));
const androidBuildConfig = fs.readFileSync(path.join(__dirname, "..", "src-tauri/gen/android/app/build.gradle.kts"), "utf8");
const defaultNames = [
  "Movies", "Classic Movies", "Independent Films", "Action & Adventure Movies",
  "Science Fiction & Fantasy Movies", "Romance & Drama Movies", "Mystery & Thriller Movies",
  "Family & Animated Movies", "Documentaries", "Technology", "Music", "Education", "News",
  "Sports", "Gaming", "Travel", "Food & Cooking", "Science & Nature", "Comedy", "Comedy Shows",
  "History & Culture", "Health & Fitness", "Animals", "Art & Design",
  "Business & Finance", "DIY & Crafts", "Kids & Family", "Podcasts & Interviews",
  "Horror Movies", "Western Movies", "Short Films", "Anime", "Cartoons", "Live Concerts",
  "Classical Music", "Jazz & Blues", "Dance", "Stand-Up Comedy", "Cooking Shows",
  "Home & Garden", "Cars & Motorsports", "Space & Astronomy", "Language Learning",
  "Philosophy & Ideas", "Architecture", "Fashion & Style", "Personal Development",
  "Board Games & Tabletop", "Outdoor Adventures", "World Cinema"
];

function createApp(savedState, options = {}) {
  const elements = new Map();
  const makeElement = () => ({
    children: [],
    className: "",
    disabled: false,
    hidden: false,
    open: false,
    innerHTML: "",
    textContent: "",
    value: "",
    attributes: {},
    append(...items) { this.children.push(...items); },
    replaceChildren(...items) { this.children = items; },
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; },
    getAttribute(name) { return this.attributes[name] || null; },
    querySelectorAll() { return this.controls || []; },
    setCustomValidity() {},
    reportValidity() {},
    focus() { this.focused = true; },
    showModal() { this.open = true; },
    close() { this.open = false; }
  });
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, makeElement());
      return elements.get(id);
    },
    querySelectorAll(selector) {
      return selector === "dialog[open]"
        ? [...elements.values()].filter(element => element.open)
        : [];
    },
    querySelector(selector) {
      return selector === "dialog[open]"
        ? [...elements.values()].find(element => element.open) || null
        : null;
    },
    createElement: makeElement,
    documentElement: {
      classes: new Set(),
      classList: {
        add(name) { document.documentElement.classes.add(name); },
        remove(name) { document.documentElement.classes.delete(name); },
        contains(name) { return document.documentElement.classes.has(name); }
      },
      style: {
        properties: {},
        setProperty(name, value) { this.properties[name] = value; }
      },
      setAttribute(name, value) { this.attributes ||= {}; this.attributes[name] = value; }
    }
  };
  const today = new Date();
  const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const completedNames = new Set([
    ...defaultNames,
    ...(savedState.channels || []).map(channel => channel.name)
  ]);
  for (const name of options.pendingNames || []) completedNames.delete(name);
  const blocked = Object.fromEntries([...completedNames].map(name => [name, true]));
  for (const name of options.pendingNames || []) delete blocked[name];
  const attempts = Object.fromEntries([...completedNames].map(name => [name, 5]));
  for (const name of options.pendingNames || []) attempts[name] = 0;
  const storage = new Map(options.firstRun ? [] : [["my-tv-2.0-state", JSON.stringify({
    ...savedState,
    discoveryRuns: savedState.discoveryRuns || {
      [dateKey]: Object.fromEntries([...completedNames].map(name => [name, 0]))
    },
    discoveryAttempts: savedState.discoveryAttempts || { [dateKey]: attempts },
    discoveryBlocked: savedState.discoveryBlocked || { [dateKey]: blocked }
  })]]);
  const playerInstances = [];
  const clock = options.clock || { now: Date.now() };
  class TestDate extends Date {
    constructor(...args) { super(...(args.length ? args : [clock.now])); }
    static now() { return clock.now; }
  }
  class MockPlayer {
    constructor(_element, playerOptions) {
      this.options = playerOptions;
      this.events = playerOptions.events;
      this.loaded = [];
      this.currentTime = 0;
      this.duration = 0;
      playerInstances.push(this);
    }
    loadVideoById(video) {
      this.loaded.push(video);
      this.currentTime = video.startSeconds || 0;
    }
    playVideo() { this.played = true; }
    stopVideo() { this.stopped = true; }
    getCurrentTime() { return this.currentTime; }
    getDuration() { return this.duration; }
  }
  const math = Object.create(Math);
  if (options.random) math.random = options.random;
  const window = {
    __TAURI__: options.native === false ? undefined : {
      core: { invoke: options.invoke || (async () => ({ results: {}, errors: {} })) }
    },
    YT: { Player: MockPlayer, PlayerState: { ENDED: 0, PLAYING: 1 } },
    __MY_TV_GET_VERSION__: options.getVersion,
    __MY_TV_OPEN_URL__: options.openUrl,
    listeners: {},
    addEventListener(name, callback) {
      (this.listeners[name] ||= []).push(callback);
    },
    open() {}
  };
  const context = {
    Date: TestDate,
    JSON,
    Map,
    Math: math,
    Object: options.Object || Object,
    Promise,
    Set,
    URL,
    document,
    localStorage: {
      getItem: key => storage.get(key) || null,
      setItem: (key, value) => {
        if (options.storageError) throw new Error("storage full");
        storage.set(key, value);
      }
    },
    navigator: { userAgent: options.userAgent || "" },
    setTimeout: (callback, delay) => {
      const timer = { callback, delay };
      timers.push(timer);
      return timer;
    },
    clearTimeout(timer) { if (timer) timer.cancelled = true; },
    window,
    YT: window.YT,
    fetch: options.fetch || (async () => { throw new Error("web backend should not run in native mode"); }),
    console
  };
  const timers = [];
  vm.runInNewContext(source, context);
  return {
    context,
    document,
    elements,
    playerInstances,
    clock,
    timers,
    storage,
    state: () => JSON.parse(vm.runInNewContext("JSON.stringify(state)", context))
  };
}

test("legacy channels, videos, and play history survive migration", () => {
  const app = createApp({
    channels: [{ name: "Movies", videos: [{ id: "saved-video-1", title: "Keep me" }] }],
    playHistory: { Movies: { "saved-video-1": 1234 } }
  });
  const state = app.state();
  assert.equal(state.channels.find(channel => channel.name === "Movies").videos[0].id, "saved-video-1");
  assert.equal(state.playHistory.Movies["saved-video-1"], 1234);
  assert.ok(state.channels.some(channel => channel.name === "Comedy"));
  assert.equal(state.channels.length, 50);
});

test("first launch seeds 50 distinct built-in channels in the established order", () => {
  const app = createApp({ channels: [], playHistory: {} }, { firstRun: true });
  const channels = app.state().channels;
  assert.equal(channels.length, 50);
  assert.equal(new Set(channels.map(channel => channel.name)).size, 50);
  assert.deepEqual(Array.from(channels, channel => channel.name), defaultNames);
});

test("queue guide estimates offsets from video durations and reflects future selection", () => {
  const app = createApp({
    channels: [{
      name: "My Queue",
      videos: [
        { id: "video-000001", title: "One", duration: 60 },
        { id: "video-000002", title: "Two", duration: 120 },
        { id: "video-000003", title: "Three", duration: 90 }
      ],
      queueIndex: 0
    }],
    playHistory: {}
  });
  const index = app.state().channels.findIndex(channel => channel.name === "My Queue");
  app.context.playAt(index, 2);
  const state = app.state();
  const channel = state.channels.find(item => item.name === "My Queue");
  const guide = app.context.guideEntries(channel, 3);
  assert.equal(channel.queueIndex, 2);
  assert.deepEqual(Array.from(guide, item => item.video.id), ["video-000003", "video-000001", "video-000002"]);
  assert.deepEqual(Array.from(guide, item => item.offset), [0, 90, 150]);
  assert.equal(state.playback.videoId, "video-000003");
});

test("channel guide opens as an overlay and selecting a program updates playback", () => {
  const videos = Array.from({ length: 12 }, (_, index) => ({
    id: `video-${String(index).padStart(6, "0")}`,
    title: `Program ${index}`,
    duration: 60
  }));
  const app = createApp({
    channels: [{ name: "Guide Test", videos, queueIndex: 0 }],
    playHistory: {}
  });
  let card = app.elements.get("channels").children[0];
  const guideButton = card.children[2].children.find(button => button.textContent === "Guide");
  guideButton.onclick();
  assert.equal(app.elements.get("guideDialog").open, true);
  assert.equal(app.elements.get("guideContent").children[0].children.length, 10);
  const thirdProgram = app.elements.get("guideContent").children[0].children[2].children[0];
  thirdProgram.onclick();
  assert.equal(app.state().playback.videoId, videos[2].id);
  assert.equal(app.state().channels.find(channel => channel.name === "Guide Test").queueIndex, 2);
  assert.equal(app.elements.get("guideDialog").open, false);
});

test("video end advances sequentially and player errors skip unavailable queue items", () => {
  const app = createApp({
    channels: [{
      name: "Sequential",
      videos: [
        { id: "video-000001", title: "One", duration: 60 },
        { id: "video-000002", title: "Two", duration: 120 },
        { id: "video-000003", title: "Three", duration: 90 }
      ],
      queueIndex: 0
    }],
    playHistory: {}
  });
  const index = app.state().channels.findIndex(channel => channel.name === "Sequential");
  app.context.playAt(index, 0);
  const player = app.playerInstances[0];
  player.events.onReady();
  player.events.onStateChange({ data: 0 });
  assert.equal(app.state().channels.find(channel => channel.name === "Sequential").queueIndex, 1);
  player.events.onError({ data: 101 });
  assert.equal(app.state().channels.find(channel => channel.name === "Sequential").queueIndex, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(player.loaded)), [
    { videoId: "video-000002", startSeconds: 0 },
    { videoId: "video-000003", startSeconds: 0 }
  ]);
});

test("switching channels starts a new channel's random initial video at its chosen third", async () => {
  const app = createApp(
    {
      channels: [
        { name: "First", videos: [{ id: "video-000001", title: "First video", duration: 90 }] },
        { name: "Second", videos: [
          { id: "video-000002", title: "Second video", duration: 120 },
          { id: "video-000003", title: "Second next", duration: 60 }
        ] }
      ],
      playHistory: {}
    },
    { random: () => 0.9 }
  );
  const first = app.state().channels.findIndex(channel => channel.name === "First");
  const second = app.state().channels.findIndex(channel => channel.name === "Second");
  app.context.playAt(first, 0);
  const player = app.playerInstances[0];
  player.events.onReady();
  await app.context.changeChannel(second - first);
  const state = app.state();
  assert.ok(["video-000002", "video-000003"].includes(state.playback.videoId));
  assert.equal(state.channels.find(channel => channel.name === "Second").initialStartDone, true);
  const selected = state.channels.find(channel => channel.name === "Second").videos
    .find(video => video.id === state.playback.videoId);
  assert.deepEqual(JSON.parse(JSON.stringify(player.loaded.at(-1))), {
    videoId: state.playback.videoId,
    startSeconds: Math.floor(selected.duration * 2 / 3)
  });
});

test("channels stop when switched away and resume at the elapsed live-TV position", async () => {
  const clock = { now: Date.now() };
  const app = createApp({
    channels: [
      { name: "First", videos: [
        { id: "video-000001", title: "First A", duration: 60 },
        { id: "video-000002", title: "First B", duration: 120 }
      ] },
      { name: "Second", videos: [
        { id: "video-000003", title: "Second A", duration: 120 }
      ] },
      { name: "Third", videos: [
        { id: "video-000004", title: "Third A", duration: 90 }
      ] }
    ],
    playHistory: {}
  }, { clock, random: () => 0 });
  const first = app.state().channels.findIndex(channel => channel.name === "First");
  const second = app.state().channels.findIndex(channel => channel.name === "Second");
  const third = app.state().channels.findIndex(channel => channel.name === "Third");

  app.context.playAt(first, 0, { randomizeInitial: true });
  const player = app.playerInstances[0];
  player.events.onReady();
  player.currentTime = 35;
  player.duration = 60;
  clock.now += 40_000;
  await app.context.changeChannel(second - first);
  assert.equal(player.stopped, true);

  player.currentTime = 50;
  player.duration = 120;
  clock.now += 30_000;
  player.currentTime = 80;
  await app.context.changeChannel(third - second);
  player.currentTime = 10;
  player.duration = 90;

  clock.now += 20_000;
  await app.context.changeChannel(second - third);
  assert.deepEqual(JSON.parse(JSON.stringify(player.loaded.at(-1))), {
    videoId: "video-000003",
    startSeconds: 100
  });

  clock.now += 20_000;
  await app.context.changeChannel(first - second);
  assert.deepEqual(JSON.parse(JSON.stringify(player.loaded.at(-1))), {
    videoId: "video-000002",
    startSeconds: 45
  });
  const state = app.state();
  assert.equal(state.channels.find(channel => channel.name === "Second").livePositionSeconds, 100);
  assert.equal(state.channels.find(channel => channel.name === "Third").livePositionSeconds, 10);
});

test("returning after a queue boundary resumes the video selected by elapsed channel time", async () => {
  const clock = { now: Date.now() };
  const app = createApp({
    channels: [
      { name: "First", videos: [
        { id: "video-000001", title: "First A", duration: 60 },
        { id: "video-000002", title: "First B", duration: 90 },
        { id: "video-000003", title: "First C", duration: 120 }
      ] },
      { name: "Second", videos: [{ id: "video-000004", title: "Second A", duration: 90 }] }
    ],
    playHistory: {}
  }, { clock, random: () => 0 });
  const first = app.state().channels.findIndex(channel => channel.name === "First");
  const second = app.state().channels.findIndex(channel => channel.name === "Second");
  app.context.playAt(first, 0);
  const player = app.playerInstances[0];
  player.events.onReady();
  player.currentTime = 50;
  player.duration = 60;
  await app.context.changeChannel(second - first);

  clock.now += 35_000;
  player.currentTime = 35;
  player.duration = 90;
  await app.context.changeChannel(first - second);

  assert.deepEqual(JSON.parse(JSON.stringify(player.loaded.at(-1))), {
    videoId: "video-000002",
    startSeconds: 25
  });
});

test("initial playback randomly chooses a video and a duration third; later videos start at zero", () => {
  const videos = Array.from({ length: 10 }, (_, index) => ({
    id: `video-${String(index).padStart(6, "0")}`,
    title: `Program ${index}`,
    duration: 900
  }));
  const randomValues = [0.6, 0.9];
  const app = createApp({
    channels: [{ name: "Random start", videos, queueIndex: 0 }],
    playHistory: {}
  }, { random: () => randomValues.shift() ?? 0 });
  const index = app.state().channels.findIndex(channel => channel.name === "Random start");
  app.context.playAt(index, 0, { randomizeInitial: true });
  const first = app.playerInstances[0];
  assert.equal(first.options.videoId, videos[6].id);
  assert.equal(first.options.playerVars.start, 600);
  assert.deepEqual(app.state().channels.find(channel => channel.name === "Random start").playedVideoIds, [videos[6].id]);
  first.events.onReady();
  assert.equal(first.played, true);
  assert.equal(app.elements.get("notice").textContent, "");
  assert.equal(app.elements.get("resumeBtn").hidden, true);
  app.context.nextVideo();
  assert.deepEqual(JSON.parse(JSON.stringify(first.loaded[0])), { videoId: videos[7].id, startSeconds: 0 });
});

test("first playback never starts at 0:00 when a known duration is available", () => {
  const videos = Array.from({ length: 4 }, (_, index) => ({
    id: `video-${String(index).padStart(6, "0")}`,
    title: `Program ${index}`,
    duration: 300
  }));
  const randomValues = [0.2, 0];
  const app = createApp({
    channels: [{ name: "Nonzero start", videos }],
    playHistory: {}
  }, { random: () => randomValues.shift() ?? 0 });
  const index = app.state().channels.findIndex(channel => channel.name === "Nonzero start");
  app.context.playAt(index, 0, { randomizeInitial: true });
  const first = app.playerInstances[0];
  assert.equal(first.options.playerVars.start, 100);
  assert.ok(first.options.playerVars.start > 0);
});

test("initial discovery retries an underfilled channel with alternate topics and clears progress", async () => {
  const calls = [];
  let releaseFirstSearch;
  const videos = (start, count) => Array.from({ length: count }, (_, index) => ({
    id: `video-${String(start + index).padStart(6, "0")}`,
    title: `Movie ${start + index}`,
    duration: 600
  }));
  const app = createApp({
    channels: [],
    playHistory: {},
    preferences: { searchLanguage: "en", languageSetupComplete: true }
  }, {
    pendingNames: ["Movies"],
    invoke: async (_command, args) => {
      calls.push(args.channels[0]);
      if (calls.length === 1) {
        return new Promise(resolve => { releaseFirstSearch = resolve; });
      }
      return { results: { Movies: videos(5, 5) }, errors: {} };
    }
  });

  await new Promise(resolve => setImmediate(resolve));
  assert.equal(app.elements.get("discoveryProgressWrap").hidden, false);
  assert.ok(releaseFirstSearch);
  app.context.playAt(app.state().channels.findIndex(channel => channel.name === "Movies"), 0);
  assert.equal(app.playerInstances.length, 0);
  releaseFirstSearch({ results: { Movies: videos(0, 5) }, errors: {} });
  for (let attempt = 0; attempt < 20 && calls.length < 2; attempt++) {
    await new Promise(resolve => setImmediate(resolve));
  }
  for (let attempt = 0; attempt < 20 && !app.elements.get("discoveryProgressWrap").hidden; attempt++) {
    await new Promise(resolve => setImmediate(resolve));
  }

  const state = app.state();
  const movies = state.channels.find(channel => channel.name === "Movies");
  assert.equal(calls.length, 2);
  assert.deepEqual(Array.from(calls[0].topics), ["full-length feature films", "complete full movie official film", "independent feature-length movie"]);
  assert.deepEqual(Array.from(calls[1].topics), ["complete full movie official film", "independent feature-length movie", "full-length feature films"]);
  assert.equal(movies.videos.length, 10);
  assert.equal(app.elements.get("discoveryProgressWrap").hidden, true);
  assert.equal(app.playerInstances.length, 1);
  assert.ok(app.playerInstances[0].options.playerVars.start > 0);
});

test("native discovery completes channels in order and starts playback before later channels finish", async () => {
  const calls = [];
  let releaseFirstChannel;
  let releaseSecondChannel;
  const app = createApp({
    channels: [],
    playHistory: {},
    preferences: { searchLanguage: "en", languageSetupComplete: true }
  }, {
    pendingNames: ["Movies", "Technology"],
    invoke: async (_command, args) => {
      const channelName = args.channels[0].name;
      calls.push(channelName);
      return new Promise(resolve => {
        if (channelName === "Movies") releaseFirstChannel = resolve;
        else releaseSecondChannel = resolve;
      });
    }
  });
  for (let attempt = 0; attempt < 20 && calls.length === 0; attempt++) {
    await new Promise(resolve => setImmediate(resolve));
  }
  const moviesIndex = app.state().channels.findIndex(channel => channel.name === "Movies");
  app.context.playAt(moviesIndex, 0);
  assert.deepEqual(calls, ["Movies"]);
  assert.match(app.elements.get("discoveryProgressLabel").textContent, /Movies \(1\/2\)/);

  releaseFirstChannel({
    results: { Movies: [{ id: "abcdefghijk", title: "First result", duration: 300 }] },
    errors: {}
  });
  for (let attempt = 0; attempt < 20 && calls.length < 2; attempt++) {
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.deepEqual(calls, ["Movies", "Technology"]);
  assert.equal(app.state().playback.videoId, "abcdefghijk");
  assert.equal(app.playerInstances.length, 1);
  assert.match(app.elements.get("discoveryProgressLabel").textContent, /Technology \(2\/2\)/);

  releaseSecondChannel({
    results: { Technology: [] },
    errors: { Technology: "temporary search issue" }
  });
  for (let attempt = 0; attempt < 20 && !app.elements.get("discoveryProgressWrap").hidden; attempt++) {
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.equal(app.state().playback.videoId, "abcdefghijk");
  assert.equal(app.elements.get("discoveryProgressWrap").hidden, true);
});

test("website discovery exposes and plays early library results while other channels are searching", async () => {
  const app = createApp({
    channels: [],
    playHistory: {},
    preferences: { searchLanguage: "en", languageSetupComplete: true }
  }, {
    native: false,
    pendingNames: ["Movies"],
    fetch: async url => {
      if (url === "/api/migrate") return { ok: true, json: async () => ({ migrated: true }) };
      if (url === "/api/discover") return {
        ok: true,
        json: async () => ({ started: true, message: "Discovery started." })
      };
      if (url === "/api/status") return {
        ok: true,
        json: async () => ({
          running: true,
          current: "Technology",
          message: "Searching Technology…",
          done: 1,
          total: 20,
          counts: { Movies: 1 },
          daily: { Movies: 1 },
          attempts: { Movies: 1 },
          errors: {}
        })
      };
      if (url.startsWith("/api/library")) return {
        ok: true,
        json: async () => ({
          Movies: [{ id: "abcdefghijk", title: "First result", duration: 300 }]
        })
      };
      throw new Error(`Unexpected request: ${url}`);
    }
  });

  const moviesIndex = app.state().channels.findIndex(channel => channel.name === "Movies");
  app.context.playAt(moviesIndex, 0);
  for (let attempt = 0; attempt < 20 && app.state().playback.videoId !== "abcdefghijk"; attempt++) {
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.equal(app.state().playback.videoId, "abcdefghijk");
  assert.equal(app.playerInstances.length, 1);
  assert.equal(app.elements.get("discoveryProgressWrap").hidden, false);
  assert.match(app.elements.get("discoveryStatus").textContent, /Searching Technology/);
});

test("queue exhaustion requests a ten-video refill and resumes with newly discovered items", async () => {
  const calls = [];
  const app = createApp({
    channels: [{
      name: "Refill",
      videos: [{ id: "video-000001", title: "First", duration: 60 }],
      queueIndex: 0
    }],
    playHistory: {},
    preferences: { searchLanguage: "en", languageSetupComplete: true }
  }, {
    pendingNames: [],
    invoke: async (command, args) => {
      calls.push({ command, args });
      return {
        results: {
          Refill: [{ id: "video-000002", title: "Next", duration: 90 }]
        },
        errors: {}
      };
    }
  });
  vm.runInNewContext("state.discoveryAttempts[localDateKey()].Refill = 0", app.context);
  const index = app.state().channels.findIndex(channel => channel.name === "Refill");
  app.context.playAt(index, 0);
  await app.context.nextVideo();
  const state = app.state();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].command, "discover_videos");
  assert.equal(calls[0].args.channels[0].limit, 10);
  assert.equal(state.playback.videoId, "video-000002");
  assert.deepEqual(state.channels.find(channel => channel.name === "Refill").videos.map(video => video.id), [
    "video-000001", "video-000002"
  ]);
});

test("spoken-language confidence separates explicit audio metadata from title hints", () => {
  const app = createApp({ channels: [], playHistory: {} });
  assert.equal(app.context.spokenLanguage({ title: "Hindi dubbed film" }).confidence, "likely");
  assert.equal(app.context.spokenLanguage({ title: "हिंदी फिल्म" }).code, "hi");
  assert.equal(app.context.spokenLanguage({ title: "Film title", audioLanguage: "en" }).confidence, "confirmed");
  assert.equal(app.context.spokenLanguage({ title: "Film title" }).confidence, "unknown");
});

test("first run uses Any language and starts automatic discovery without blocking playback", async () => {
  const discoveryCalls = [];
  const videos = Array.from({ length: 10 }, (_, index) => ({
    id: `abcdefghij${index}`,
    title: `Movie ${index}`,
    duration: 600
  }));
  const app = createApp({ channels: [], playHistory: {} }, {
    pendingNames: ["Movies"],
    invoke: async (...args) => {
      discoveryCalls.push(args);
      return { results: { Movies: videos }, errors: {} };
    }
  });
  assert.equal(app.state().preferences.searchLanguage, "auto");
  assert.equal(app.state().preferences.languageSetupComplete, true);
  assert.equal(app.elements.get("discoverBtn").disabled, true);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(discoveryCalls.length, 1);
  assert.equal(discoveryCalls[0][0], "discover_videos");
  assert.equal(discoveryCalls[0][1].preferredLanguage, "auto");
  assert.equal(app.state().channels.find(channel => channel.name === "Movies").videos.length, 10);
  assert.ok(videos.some(video => video.id === app.state().playback.videoId));
  assert.equal(app.playerInstances.length, 1);
  assert.ok(app.elements.get("languageSuggestions").children.length >= 180);
  assert.ok(app.elements.get("languageSuggestions").children.some(option => option.value === "Kurdish"));

  app.elements.get("settingsLanguage").value = "Any language";
  app.elements.get("settingsUiLanguage").value = "es";
  app.elements.get("settingsTheme").value = "forest";
  app.elements.get("settingsForm").onsubmit({ preventDefault() {} });
  assert.equal(app.state().preferences.searchLanguage, "auto");
  assert.equal(app.state().preferences.uiLanguage, "es");
  assert.equal(app.state().preferences.languageSetupComplete, true);
  assert.equal(app.state().preferences.theme, "forest");
  assert.equal(app.document.documentElement.attributes["data-theme"], "forest");
  assert.equal(app.document.documentElement.lang, "es");
  assert.equal(app.context.translate("settings"), "Ajustes");
  const saved = JSON.parse(app.storage.get("my-tv-2.0-state"));
  const restored = createApp(saved);
  assert.equal(restored.state().preferences.uiLanguage, "es");
  assert.equal(restored.state().preferences.theme, "forest");
});

test("Android first launch saves the chosen language and theme before discovery", async () => {
  const discoveryCalls = [];
  const videos = Array.from({ length: 10 }, (_, index) => ({
    id: `setupvideo${String(index).padStart(3, "0")}`,
    title: `Setup video ${index}`,
    duration: 600
  }));
  const app = createApp({ channels: [], playHistory: {} }, {
    firstRun: true,
    native: true,
    userAgent: "Android TV",
    pendingNames: ["Movies"],
    invoke: async (...args) => {
      discoveryCalls.push(args);
      return { results: { Movies: videos }, errors: {} };
    }
  });

  assert.equal(app.elements.get("firstRunDialog").open, true);
  assert.equal(app.elements.get("firstRunUiLanguageChoice").focused, true);
  assert.ok(app.elements.get("firstRunLanguage").children.length >= 180);
  assert.equal(app.state().preferences.languageSetupComplete, false);
  assert.equal(discoveryCalls.length, 0);

  app.elements.get("firstRunUiLanguageChoice").onclick();
  assert.equal(app.elements.get("firstRunChoiceDialog").open, true);
  app.elements.get("firstRunChoiceOptions").children.find(option => option.value === "es").onclick();
  assert.equal(app.elements.get("firstRunUiLanguage").value, "es");
  assert.equal(app.elements.get("firstRunUiLanguageChoice").textContent, "Español");

  app.elements.get("firstRunLanguageChoice").onclick();
  assert.ok(app.elements.get("firstRunChoiceOptions").children.length >= 180);
  app.elements.get("firstRunChoiceOptions").children.find(option => option.value === "es").onclick();
  app.elements.get("firstRunThemeChoice").onclick();
  app.elements.get("firstRunChoiceOptions").children.find(option => option.value === "forest").onclick();

  vm.runInNewContext(
    "state.discoveryAttempts[localDateKey()] = Object.fromEntries(state.channels.map(channel => [channel.name, 5])); state.discoveryAttempts[localDateKey()].Movies = 0",
    app.context
  );
  app.elements.get("firstRunForm").onsubmit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(app.elements.get("firstRunDialog").open, false);
  assert.equal(app.state().preferences.searchLanguage, "es");
  assert.equal(app.state().preferences.uiLanguage, "es");
  assert.equal(app.state().preferences.theme, "forest");
  assert.equal(discoveryCalls.length, 1);
  assert.equal(discoveryCalls[0][1].preferredLanguage, "Spanish");

  const saved = JSON.parse(app.storage.get("my-tv-2.0-state"));
  const returningUser = createApp(saved, {
    native: true,
    userAgent: "Android TV",
    pendingNames: []
  });
  assert.equal(returningUser.document.getElementById("firstRunDialog").open, false);
  returningUser.elements.get("settingsBtn").onclick();
  assert.equal(returningUser.elements.get("settingsDialog").open, true);
  returningUser.elements.get("settingsLanguage").value = "French";
  returningUser.elements.get("settingsUiLanguage").value = "ar";
  returningUser.elements.get("settingsTheme").value = "rose";
  returningUser.elements.get("settingsForm").onsubmit({ preventDefault() {} });
  assert.equal(returningUser.state().preferences.searchLanguage, "fr");
  assert.equal(returningUser.state().preferences.uiLanguage, "ar");
  assert.equal(returningUser.state().preferences.theme, "rose");
  assert.equal(returningUser.state().preferences.languageSetupComplete, true);
});

test("Discover now saves the selected language before sending discovery requests", async () => {
  const discoveryCalls = [];
  const videos = Array.from({ length: 10 }, (_, index) => ({
    id: `langvideo${String(index).padStart(3, "0")}`,
    title: `Language video ${index}`,
    duration: 600
  }));
  const app = createApp({ channels: [], playHistory: {} }, {
    pendingNames: [],
    invoke: async (command, args) => {
      if (command === "discover_videos") discoveryCalls.push(args);
      return { results: { Movies: videos }, errors: {} };
    }
  });
  vm.runInContext(
    "state.discoveryAttempts[localDateKey()] = Object.fromEntries(state.channels.map(channel => [channel.name, 5])); state.discoveryAttempts[localDateKey()].Movies = 0; state.discoveryRuns[localDateKey()] = {};",
    app.context
  );
  app.elements.get("settingsLanguage").value = "Kurdish";
  app.elements.get("settingsUiLanguage").value = "en";
  app.elements.get("settingsTheme").value = "ocean";
  app.elements.get("discoverBtn").onclick();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(app.state().preferences.searchLanguage, "ku");
  assert.equal(discoveryCalls.length, 1);
  assert.equal(discoveryCalls[0].preferredLanguage, "Kurdish");
  assert.equal(JSON.parse(app.storage.get("my-tv-2.0-state")).preferences.searchLanguage, "ku");
});

test("TV menu exposes persistent custom channel creation", () => {
  const app = createApp({ channels: [], playHistory: {} });
  app.elements.get("tvMenuButton").onclick();
  assert.equal(app.elements.get("tvMenuDialog").open, true);
  app.elements.get("tvAddChannelBtn").onclick();
  assert.equal(app.elements.get("tvMenuDialog").open, false);
  assert.equal(app.elements.get("channelDialog").open, true);
  app.document.getElementById("channelName").value = "Local Comedy";
  app.document.getElementById("channelTopic").value = "official comedy show";
  app.elements.get("channelForm").onsubmit({ preventDefault() {} });
  const saved = JSON.parse(app.storage.get("my-tv-2.0-state"));
  const custom = saved.channels.find(channel => channel.name === "Local Comedy");
  assert.ok(custom);
  assert.deepEqual(custom.searchTopics, ["official comedy show"]);
  const restored = createApp(saved);
  assert.ok(restored.state().channels.some(channel => channel.name === "Local Comedy"));
  restored.context.openTvMenu();
  assert.ok(restored.elements.get("tvChannelList").children.some(option =>
    option.children[0].children[0].textContent.includes("Local Comedy")));
});

test("settings remain open and preferences roll back if device storage cannot save", () => {
  const app = createApp({
    channels: [],
    playHistory: {},
    preferences: { searchLanguage: "en", uiLanguage: "en", theme: "ocean" }
  }, { storageError: true });
  app.elements.get("settingsLanguage").value = "Spanish";
  app.elements.get("settingsUiLanguage").value = "es";
  app.elements.get("settingsTheme").value = "forest";
  app.elements.get("settingsDialog").showModal();
  app.elements.get("settingsForm").onsubmit({ preventDefault() {} });
  assert.equal(app.state().preferences.uiLanguage, "en");
  assert.equal(app.state().preferences.theme, "ocean");
  assert.equal(app.elements.get("settingsDialog").open, true);
  assert.match(app.elements.get("notice").textContent, /Could not save settings/);
});

test("TV remote MENU opens the drawer and Up switches channels after it closes", () => {
  const legacyObject = Object.create(Object);
  legacyObject.hasOwn = undefined;
  const app = createApp({
    channels: [
      { name: "First", videos: [{ id: "abcdefghijk", title: "First video", duration: 60 }] },
      { name: "Second", videos: [{ id: "abcdefghijl", title: "Second video", duration: 60 }] }
    ],
    playHistory: {}
  }, { Object: legacyObject, userAgent: "Mozilla/5.0 (Linux; Android 7.1.2)" });
  assert.equal(app.document.documentElement.classList.contains("tv-mode"), true);
  assert.equal(app.elements.get("tvMenuDialog").open, true);
  assert.equal(app.elements.get("tvChannelList").children.length, defaultNames.length + 2);
  assert.equal(app.elements.get("channelLabel").textContent, "First");
  assert.equal(app.elements.get("channelNumber").textContent, "01");

  app.context.handleTvRemoteKey({
    type: "tv-menu",
    preventDefault() {}
  });
  assert.equal(app.elements.get("tvMenuDialog").open, false);
  app.context.handleTvDpad("up");
  assert.equal(app.state().playback.channelId, app.state().channels[1].id);
  assert.equal(app.state().playback.videoId, "abcdefghijl");
  assert.equal(app.elements.get("channelLabel").textContent, "Second");
  assert.equal(app.elements.get("channelNumber").textContent, "02");
});

test("regular playback buffers multi-digit channel entry and ignores stale timeout callbacks", () => {
  const channels = defaultNames.slice(0, 12).map((name, index) => ({
    name,
    videos: [{ id: `video-${String(index).padStart(6, "0")}`, title: name, duration: 60 }]
  }));
  const app = createApp({ channels, playHistory: {} }, { native: false });
  const [handleKeydown] = app.context.window.listeners.keydown;
  const enter = (key, extra = {}) => handleKeydown({
    type: "keydown",
    key,
    preventDefault() {},
    ...extra
  });

  enter("1");
  const staleTimer = app.timers.at(-1);
  assert.equal(app.elements.get("channelNumber").textContent, "01");
  assert.equal(app.elements.get("channelNumber").getAttribute("data-channel-entry"), "true");
  enter("2");
  const currentTimer = app.timers.at(-1);
  assert.equal(staleTimer.cancelled, true);
  assert.equal(currentTimer.delay, 2000);
  assert.equal(app.elements.get("channelNumber").textContent, "12");
  assert.equal(app.state().playback.channelId, app.state().channels[0].id);

  staleTimer.callback();
  assert.equal(app.state().playback.channelId, app.state().channels[0].id);
  assert.equal(app.elements.get("channelNumber").textContent, "12");
  currentTimer.callback();
  assert.equal(app.state().playback.channelId, app.state().channels[11].id);
  assert.equal(app.elements.get("channelNumber").textContent, "12");
  assert.equal(app.elements.get("channelNumber").getAttribute("data-channel-entry"), null);
});

test("zero can lead a channel number and tunes only after the entry timeout", () => {
  const channels = defaultNames.slice(0, 20).map((name, index) => ({
    name,
    videos: [{ id: `video-${String(index).padStart(6, "0")}`, title: name, duration: 60 }]
  }));
  const app = createApp({ channels, playHistory: {} }, { native: false });
  const [handleKeydown] = app.context.window.listeners.keydown;
  const enter = key => handleKeydown({ type: "keydown", key, preventDefault() {} });

  enter("0");
  assert.equal(app.elements.get("channelNumber").textContent, "00");
  const zeroTimer = app.timers.at(-1);
  enter("2");
  assert.equal(zeroTimer.cancelled, true);
  assert.equal(app.elements.get("channelNumber").textContent, "02");
  assert.equal(app.state().playback.channelId, app.state().channels[0].id);
  assert.equal(app.timers.at(-1).delay, 2000);
  app.timers.at(-1).callback();
  assert.equal(app.state().playback.channelId, app.state().channels[1].id);
});

test("channel entry shows each typed digit before tuning to the completed number", () => {
  const channels = defaultNames.slice(0, 20).map((name, index) => ({
    name,
    videos: [{ id: `video-${String(index).padStart(6, "0")}`, title: name, duration: 60 }]
  }));
  const app = createApp({ channels, playHistory: {} }, { native: false });
  const [handleKeydown] = app.context.window.listeners.keydown;
  const enter = key => handleKeydown({ type: "keydown", key, preventDefault() {} });

  enter("1");
  const firstDigitTimer = app.timers.at(-1);
  assert.equal(app.elements.get("channelNumber").textContent, "01");
  assert.equal(app.state().playback.channelId, app.state().channels[0].id);
  enter("7");
  assert.equal(firstDigitTimer.cancelled, true);
  assert.equal(app.elements.get("channelNumber").textContent, "17");
  assert.equal(app.state().playback.channelId, app.state().channels[0].id);
  assert.equal(app.timers.at(-1).delay, 2000);
  app.timers.at(-1).callback();
  assert.equal(app.state().playback.channelId, app.state().channels[16].id);
});

test("repeated digit keydown does not corrupt a pending channel entry", () => {
  const app = createApp({
    channels: defaultNames.slice(0, 2).map((name, index) => ({
      name,
      videos: [{ id: `video-${String(index).padStart(6, "0")}`, title: name, duration: 60 }]
    })),
    playHistory: {}
  }, { native: false });
  const [handleKeydown] = app.context.window.listeners.keydown;
  const enter = (key, repeat = false) => handleKeydown({
    type: "keydown", key, repeat, preventDefault() {}
  });

  enter("2");
  const timer = app.timers.at(-1);
  assert.equal(timer.delay, 2000);
  enter("2", true);
  assert.equal(app.timers.at(-1), timer);
  assert.equal(app.elements.get("channelNumber").textContent, "02");
  timer.callback();
  assert.equal(app.state().playback.channelId, app.state().channels[1].id);
  assert.equal(app.elements.get("channelNumber").textContent, "02");
});

test("active channel and video metadata survive localized rerenders", () => {
  assert.doesNotMatch(htmlSource, /id="videoTitle"[^>]*data-i18n=/);
  assert.doesNotMatch(htmlSource, /id="channelLabel"[^>]*data-i18n=/);
  const app = createApp({
    channels: [{
      name: "First",
      videos: [{ id: "abcdefghijk", title: "Current video title", duration: 60 }]
    }],
    playHistory: {},
    preferences: { uiLanguage: "es" }
  });

  assert.equal(app.elements.get("videoTitle").textContent, "Nada en reproducción");
  assert.equal(app.elements.get("channelLabel").textContent, "First");
  app.context.playAt(0, 0);
  app.context.render();
  assert.equal(app.elements.get("videoTitle").textContent, "Current video title");
  assert.equal(app.elements.get("channelLabel").textContent, "First");
});

test("channel entry ignores text-field digits and restores the current number for invalid input", () => {
  const app = createApp({
    channels: defaultNames.slice(0, 2).map((name, index) => ({
      name,
      videos: [{ id: `video-${String(index).padStart(6, "0")}`, title: name, duration: 60 }]
    })),
    playHistory: {}
  }, { native: false });
  const [handleKeydown] = app.context.window.listeners.keydown;
  const enter = (key, extra = {}) => handleKeydown({
    type: "keydown", key, preventDefault() {}, ...extra
  });

  enter("2", { target: { tagName: "INPUT" } });
  assert.equal(app.timers.length, 0);
  enter("9");
  enter("9");
  assert.equal(app.elements.get("channelNumber").textContent, "99");
  app.timers.at(-1).callback();
  assert.equal(app.state().playback.channelId, app.state().channels[0].id);
  assert.equal(app.elements.get("channelNumber").textContent, "01");
  assert.equal(app.elements.get("channelNumber").getAttribute("data-channel-entry"), null);
});

test("native fullscreen digit events work independently of WebView focus", () => {
  const app = createApp({
    channels: defaultNames.slice(0, 2).map((name, index) => ({
      name,
      videos: [{ id: `video-${String(index).padStart(6, "0")}`, title: name, duration: 60 }]
    })),
    playHistory: {}
  }, { userAgent: "Mozilla/5.0 (Linux; Android 7.1.2)" });
  app.elements.get("tvMenuDialog").close();
  const [handleDigit] = app.context.window.listeners["tv-digit"];
  handleDigit({ type: "tv-digit", detail: { digit: "2" }, preventDefault() {} });
  assert.equal(app.elements.get("channelNumber").textContent, "02");
  assert.equal(app.state().playback.channelId, app.state().channels[0].id);
  assert.equal(app.elements.get("channelNumber").textContent, "02");
  app.timers.find(timer => timer.delay === 2000).callback();
  assert.equal(app.state().playback.channelId, app.state().channels[1].id);
  assert.equal(app.elements.get("channelNumber").textContent, "02");
});

test("playback has no interactive YouTube controls", () => {
  const app = createApp({
    channels: [{ name: "First", videos: [{ id: "abcdefghijk", title: "First", duration: 60 }] }],
    playHistory: {}
  });
  app.context.playAt(0, 0);
  const playerVars = app.playerInstances[0].options.playerVars;
  assert.equal(playerVars.controls, 0);
  assert.equal(playerVars.disablekb, 1);
  assert.match(styleSource, /#player\{[^}]*pointer-events:none/);
});

test("transport remote keys cannot pause or skip while menu and D-pad navigation work", () => {
  const app = createApp({
    channels: defaultNames.slice(0, 2).map((name, index) => ({
      name,
      videos: [{ id: `video-${String(index).padStart(6, "0")}`, title: name, duration: 60 }]
    })),
    playHistory: {}
  }, { userAgent: "Mozilla/5.0 (Linux; Android 7.1.2)" });
  const [handleKeydown] = app.context.window.listeners.keydown;
  for (const key of ["MediaPlay", "MediaPause", "MediaPlayPause", "MediaStop", "MediaNextTrack", "MediaPreviousTrack", "FastForward", "Rewind"]) {
    let prevented = false;
    let stopped = false;
    handleKeydown({
      key,
      preventDefault() { prevented = true; },
      stopPropagation() { stopped = true; }
    });
    assert.equal(prevented, true, `${key} should be consumed`);
    assert.equal(stopped, true, `${key} should not reach the embedded player`);
  }
  assert.equal(app.state().playback.channelId, app.state().channels[0].id);

  app.elements.get("tvMenuDialog").close();
  app.context.window.listeners["tv-dpad"][0]({ detail: { direction: "up" } });
  assert.equal(app.state().playback.channelId, app.state().channels[1].id);
  app.context.window.listeners["tv-menu"][0]({ type: "tv-menu", preventDefault() {} });
  assert.equal(app.elements.get("tvMenuDialog").open, true);
});

test("TV playback controls hide after 5.5 seconds and remote input reveals them", () => {
  const app = createApp({
    channels: [{ name: "First", videos: [{ id: "abcdefghijk", title: "First video", duration: 60 }] }],
    playHistory: {},
    playback: { channelId: "first", videoId: "abcdefghijk" }
  }, { userAgent: "Mozilla/5.0 (Linux; Android 7.1.2)" });
  const player = app.playerInstances[0];
  player.events.onReady();
  app.elements.get("tvMenuDialog").close();
  app.elements.get("tvMenuDialog").onclose();
  player.events.onStateChange({ data: 1 });
  const hideTimer = app.timers.at(-1);
  assert.equal(hideTimer.delay, 5500);
  hideTimer.callback();
  assert.equal(app.document.documentElement.classList.contains("tv-controls-hidden"), true);
  app.context.handleTvRemoteKey({ key: "Enter", preventDefault() {} });
  assert.equal(app.document.documentElement.classList.contains("tv-controls-hidden"), false);
  assert.equal(app.timers.at(-1).delay, 5500);
});

test("current channel remains selected while a separate focus ring moves", () => {
  assert.match(styleSource, /button:focus,a\[href\]:focus,input:focus,select:focus,textarea:focus,summary:focus,\[role=tab\]:focus,\[role=option\]:focus,\[tabindex\]:focus\{[^}]*outline:3px solid #fff;outline-offset:3px;[^}]*var\(--accent\)/);
  assert.match(styleSource, /\.first-run-choice-options button\[aria-pressed=true\]\{[^}]*color:var\(--accent-text\);font-weight:700\}/);
  assert.match(styleSource, /\.first-run-choice-options button\[aria-pressed=true\]::after\{content:"✓"/);
  assert.match(styleSource, /\.tv-channel-option\.active,.tv-channel-option\[aria-current=true\]\{border:2px solid #fff;background:var\(--accent\);color:var\(--accent-text\)/);
  assert.match(styleSource, /\.channel\.active,.channel\[aria-current=true\]\{border:2px solid #fff;background:var\(--accent\);color:var\(--accent-text\)/);
  assert.match(styleSource, /select option:checked\{background:var\(--accent\);color:var\(--accent-text\)\}/);
  assert.match(htmlSource, /id="channelNumber" aria-live="polite"/);
  assert.match(styleSource, /\.channel-controls strong\[data-channel-entry="true"\]\{color:var\(--accent\)\}/);

  const app = createApp({
    channels: [
      { name: "First", videos: [{ id: "video-000001", title: "First", duration: 60 }] },
      { name: "Second", videos: [{ id: "video-000002", title: "Second", duration: 60 }] }
    ],
    playHistory: {}
  });
  const firstCard = app.elements.get("channels").children[0];
  const firstMenuOption = app.elements.get("tvChannelList").children[0];
  app.context.playAt(1, 0);
  assert.equal(app.elements.get("channels").children[0], firstCard);
  assert.equal(firstCard.getAttribute("aria-current"), "false");
  assert.equal(app.elements.get("channels").children[1].getAttribute("aria-current"), "true");
  assert.equal(app.elements.get("tvChannelList").children[0], firstMenuOption);
  assert.equal(firstMenuOption.getAttribute("aria-current"), "false");
  assert.equal(app.elements.get("tvChannelList").children[1].getAttribute("aria-current"), "true");
  app.context.renderChannels();
  const cards = app.elements.get("channels").children;
  const menuOptions = app.elements.get("tvChannelList").children;
  assert.equal(cards[0].getAttribute("aria-current"), "false");
  assert.equal(cards[1].getAttribute("aria-current"), "true");
  assert.equal(menuOptions[0].getAttribute("aria-current"), "false");
  assert.equal(menuOptions[1].getAttribute("aria-current"), "true");
});

test("Settings About reads app version metadata and opens repository and policy externally", async () => {
  assert.equal(appConfig.version, "2.6.2");
  assert.equal(appConfig.bundle.android.versionCode, 2006003);
  assert.match(androidBuildConfig, /versionName = tauriProperties\.getProperty\("tauri\.android\.versionName", "1\.0"\)$/m);
  const openedUrls = [];
  const app = createApp({
    channels: [],
    playHistory: {},
    preferences: { searchLanguage: "en", uiLanguage: "en", theme: "ocean" }
  }, {
    native: false,
    getVersion: async () => appConfig.version,
    openUrl: async url => openedUrls.push(url)
  });

  await app.context.updateAppVersion();
  assert.equal(app.elements.get("appVersion").textContent, appConfig.version);
  assert.match(htmlSource, /<h3 data-i18n="about">About<\/h3>/);
  assert.match(htmlSource, /id="repositoryLink" href="https:\/\/github\.com\/shout-thank-excess\/aweyro-tv"/);
  assert.match(htmlSource, /id="privacyPolicyLink" href="https:\/\/github\.com\/shout-thank-excess\/aweyro-tv\/blob\/main\/PRIVACY\.md"/);
  assert.match(buildSource, /import \{ getVersion \} from "@tauri-apps\/api\/app"/);
  assert.match(buildSource, /window\.__MY_TV_GET_VERSION__ = getVersion/);
  assert.match(privacySource, /## What Aweyro TV does/);
  assert.match(privacySource, /## YouTube and other services/);

  const repositoryLink = app.elements.get("repositoryLink");
  let prevented = false;
  await repositoryLink.onclick({ preventDefault() { prevented = true; } });
  await app.elements.get("privacyPolicyLink").onclick({ preventDefault() {} });
  assert.equal(prevented, true);
  assert.deepEqual(openedUrls, [
    "https://github.com/shout-thank-excess/aweyro-tv",
    "https://github.com/shout-thank-excess/aweyro-tv/blob/main/PRIVACY.md"
  ]);
  assert.match(app.context.moveDialogFocus.toString(), /a\[href\]/);
});

test("native discovery keeps successful channels and schedules bounded retry for failed channels", async () => {
  const calls = [];
  const app = createApp(
    { channels: [], playHistory: {}, preferences: { searchLanguage: "ku", languageSetupComplete: true } },
    {
      pendingNames: ["Movies", "Technology"],
      invoke: async (_command, args) => {
        calls.push(args.channels[0].name);
        assert.equal(args.preferredLanguage, "Kurdish");
        return args.channels[0].name === "Movies"
          ? { results: { Movies: [{ id: "abcdefghijk", title: "Found", duration: 60 }] }, errors: {} }
          : { results: { Technology: [] }, errors: { Technology: "YouTube search could not be read" } };
      }
    }
  );
  await new Promise(resolve => setImmediate(resolve));
  const state = app.state();
  assert.ok(state.discoveryRuns[Object.keys(state.discoveryRuns)[0]].Movies);
  assert.equal(state.discoveryRuns[Object.keys(state.discoveryRuns)[0]].Technology, 0);
  assert.equal(state.channels.find(channel => channel.name === "Movies").videos[0].id, "abcdefghijk");
  assert.deepEqual(calls, ["Movies", "Technology"]);
  assert.equal(app.timers[0].delay, 15000);
});
