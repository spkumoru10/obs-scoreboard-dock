/**
 * OBS Tournament Manager & Sport Scoreboard - Shared State & Sync Engine
 * Supports both local HTTP server sync (OBS Dock <-> OBS Browser Source <-> Mobile/Browser)
 * and fallback BroadcastChannel + localStorage sync when opened as local file://.
 */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'peps_obs_scoreboard_state_v1';
  const CHANNEL_NAME = 'peps_obs_scoreboard_channel_v1';

  const SPORT_PRESETS = {
    football: {
      label: 'Football / ฟุตบอล',
      periods: ['1H', 'HT', '2H', 'ET1', 'ET2', 'PEN', 'FT'],
      defaultDurationSec: 45 * 60,
      countDirection: 'up',
      scoreIncrements: [1],
      hasShotClock: false,
      hasCards: true,
      hasFouls: false,
      hasSets: false
    },
    futsal: {
      label: 'Futsal / ฟุตซอล',
      periods: ['1H', 'HT', '2H', 'ET', 'PEN', 'FT'],
      defaultDurationSec: 20 * 60,
      countDirection: 'down',
      scoreIncrements: [1],
      hasShotClock: false,
      hasCards: true,
      hasFouls: true,
      hasSets: false
    },
    basketball3x3: {
      label: 'Basketball 3x3 / บาส 3x3',
      periods: ['LIVE', 'OT', 'FT'],
      defaultDurationSec: 10 * 60,
      countDirection: 'down',
      scoreIncrements: [1, 2],
      hasShotClock: true,
      shotClockDefaultSec: 12,
      hasCards: false,
      hasFouls: true,
      hasSets: false
    },
    basketball: {
      label: 'Basketball 5v5 / บาสเกตบอล',
      periods: ['Q1', 'Q2', 'HT', 'Q3', 'Q4', 'OT', 'FT'],
      defaultDurationSec: 10 * 60,
      countDirection: 'down',
      scoreIncrements: [1, 2, 3],
      hasShotClock: true,
      shotClockDefaultSec: 24,
      hasCards: false,
      hasFouls: true,
      hasSets: false
    },
    volleyball: {
      label: 'Volleyball / วอลเลย์บอล',
      periods: ['SET 1', 'SET 2', 'SET 3', 'SET 4', 'SET 5', 'FT'],
      defaultDurationSec: 0,
      countDirection: 'up',
      scoreIncrements: [1],
      hasShotClock: false,
      hasCards: false,
      hasFouls: false,
      hasSets: true
    }
  };

  function makeId(prefix) {
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 9);
  }

  function createDefaultState() {
    const teamAId = 'team_home_default';
    const teamBId = 'team_away_default';
    const match1Id = 'match_01';
    const match2Id = 'match_02';

    return {
      rev: 1,
      updatedAt: Date.now(),
      tournament: {
        name: 'PEPS CUP 2026',
        subtitle: 'รอบแบ่งกลุ่ม • สนาม 1',
        venue: 'สนามกีฬากลาง',
        showBadge: true
      },
      teams: [
        {
          id: teamAId,
          name: 'BANGKOK FC',
          shortName: 'BKK',
          color: '#e11d48',
          textColor: '#ffffff',
          logo: '',
          players: [
            { number: '1', name: 'กิตติพงษ์ (GK)', pos: 'GK' },
            { number: '7', name: 'ชนาธิป', pos: 'MF' },
            { number: '9', name: 'ศุภชัย', pos: 'FW' },
            { number: '10', name: 'ธีรศิลป์', pos: 'FW' }
          ]
        },
        {
          id: teamBId,
          name: 'CHIANGMAI UTD',
          shortName: 'CMU',
          color: '#2563eb',
          textColor: '#ffffff',
          logo: '',
          players: [
            { number: '1', name: 'ปฏิวัติ (GK)', pos: 'GK' },
            { number: '8', name: 'สารัช', pos: 'MF' },
            { number: '11', name: 'บดินทร์', pos: 'FW' },
            { number: '18', name: 'สุภโชค', pos: 'FW' }
          ]
        },
        {
          id: 'team_03',
          name: 'CHONBURI SHARKS',
          shortName: 'CHO',
          color: '#0ea5e9',
          textColor: '#ffffff',
          logo: '',
          players: [
            { number: '5', name: 'กฤษดา', pos: 'DF' },
            { number: '10', name: 'ชาญณรงค์', pos: 'MF' }
          ]
        },
        {
          id: 'team_04',
          name: 'BURIRAM THUNDER',
          shortName: 'BRU',
          color: '#1e3a8a',
          textColor: '#ffffff',
          logo: '',
          players: [
            { number: '9', name: 'ศุภณัฏฐ์', pos: 'FW' },
            { number: '2', name: 'ศศลักษณ์', pos: 'DF' }
          ]
        }
      ],
      matches: [
        {
          id: match1Id,
          label: 'Match 1 • 16:00',
          round: 'Group A',
          homeTeamId: teamAId,
          awayTeamId: teamBId,
          homeScore: 0,
          awayScore: 0,
          status: 'live'
        },
        {
          id: match2Id,
          label: 'Match 2 • 17:30',
          round: 'Group A',
          homeTeamId: 'team_03',
          awayTeamId: 'team_04',
          homeScore: 0,
          awayScore: 0,
          status: 'upcoming'
        }
      ],
      live: {
        activeMatchId: match1Id,
        sport: 'football',
        overlayVisible: true,
        autoGoalOnScore: true,
        period: '1H',
        addedMinutes: 0,
        home: {
          teamId: teamAId,
          name: 'BANGKOK FC',
          shortName: 'BKK',
          color: '#e11d48',
          logo: '',
          score: 0,
          sets: 0,
          fouls: 0,
          yellowCards: 0,
          redCards: 0,
          timeouts: 0
        },
        away: {
          teamId: teamBId,
          name: 'CHIANGMAI UTD',
          shortName: 'CMU',
          color: '#2563eb',
          logo: '',
          score: 0,
          sets: 0,
          fouls: 0,
          yellowCards: 0,
          redCards: 0,
          timeouts: 0
        },
        timer: {
          running: false,
          direction: 'up', // 'up' | 'down'
          baseSeconds: 0, // elapsed (if up) or remaining (if down) at last anchor
          durationSeconds: 45 * 60,
          startedAt: null // epoch ms when running started
        },
        shotClock: {
          running: false,
          baseSeconds: 12,
          defaultSeconds: 12,
          startedAt: null
        },
        fx: {
          goal: null, // { id, side, title, subtitle, teamName, color, logo, triggeredAt }
          card: null, // { id, side, cardType: 'yellow'|'red', playerText, teamName, color, triggeredAt }
          lowerThird: {
            visible: false,
            title: 'PEPS CUP 2026 • LIVE BROADCAST',
            subtitle: 'ถ่ายทอดสดจากสนามกีฬากลาง • คู่เอกประจำวัน'
          },
          cardView: 'none' // 'none' | 'matchup' | 'lineup' | 'halftime' | 'schedule'
        }
      },
      design: {
        theme: 'broadcast', // 'broadcast' | 'esports' | 'minimal' | '3x3' | 'custom-png'
        position: 'top-left', // 'top-left' | 'top-center' | 'top-right' | 'bottom-center'
        scale: 100,
        offsetX: 36,
        offsetY: 28,
        showLogos: true,
        showCards: true,
        showFouls: true,
        showTournamentBar: true,
        customPng: createDefaultCustomPng()
      }
    };
  }

  function createDefaultCustomPng() {
    return {
      imageUrl: '',
      naturalWidth: 960,
      naturalHeight: 110,
      fitMode: 'bar', // 'bar' | 'fullscreen'
      barWidth: 860,
      nameFormat: 'short', // 'short' | 'full'
      elements: {
        homeLogo:  { label: 'โลโก้เหย้า', visible: true, x: 5,   y: 50, size: 42, color: '#ffffff' },
        homeName:  { label: 'ชื่อเหย้า',  visible: true, x: 17,  y: 50, size: 24, color: '#ffffff' },
        homeScore: { label: 'สกอร์เหย้า', visible: true, x: 35,  y: 50, size: 34, color: '#ffffff' },
        awayScore: { label: 'สกอร์เยือน', visible: true, x: 45,  y: 50, size: 34, color: '#ffffff' },
        awayName:  { label: 'ชื่อเยือน',  visible: true, x: 63,  y: 50, size: 24, color: '#ffffff' },
        awayLogo:  { label: 'โลโก้เยือน', visible: true, x: 75,  y: 50, size: 42, color: '#ffffff' },
        period:    { label: 'ครึ่งเวลา',   visible: true, x: 90,  y: 25, size: 13, color: '#38bdf8' },
        clock:     { label: 'เวลา',      visible: true, x: 90,  y: 62, size: 24, color: '#ffffff' }
      }
    };
  }

  function ensureCustomPngConfig(design) {
    const def = createDefaultCustomPng();
    if (!design.customPng) {
      design.customPng = def;
      return design.customPng;
    }
    const cfg = design.customPng;
    if (!cfg.fitMode) cfg.fitMode = 'bar';
    if (!cfg.barWidth) cfg.barWidth = 860;
    if (!cfg.nameFormat) cfg.nameFormat = 'short';
    if (!cfg.elements) cfg.elements = {};
    Object.keys(def.elements).forEach(function (k) {
      if (!cfg.elements[k]) {
        cfg.elements[k] = Object.assign({}, def.elements[k]);
      } else {
        cfg.elements[k].label = def.elements[k].label;
      }
    });
    return cfg;
  }

  /**
   * Compute live timer seconds accurately using timestamps so Dock and Overlay
   * stay frame-accurate without drifting or hammering the server every second.
   */
  function getTimerSeconds(timer, nowMs) {
    if (!timer) return 0;
    const now = nowMs || Date.now();
    let base = Number(timer.baseSeconds) || 0;
    if (timer.running && timer.startedAt) {
      const elapsed = Math.max(0, (now - timer.startedAt) / 1000);
      if (timer.direction === 'down') {
        base = Math.max(0, base - elapsed);
      } else {
        base = base + elapsed;
      }
    }
    return Math.floor(base);
  }

  function getShotClockSeconds(shotClock, nowMs) {
    if (!shotClock) return 12;
    const now = nowMs || Date.now();
    let base = Number(shotClock.baseSeconds) || 0;
    if (shotClock.running && shotClock.startedAt) {
      const elapsed = Math.max(0, (now - shotClock.startedAt) / 1000);
      base = Math.max(0, base - elapsed);
    }
    return Math.ceil(base * 10) / 10;
  }

  function formatMMSS(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  function formatMinutesOnly(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    return Math.floor(s / 60) + 1;
  }

  /**
   * Sync Client: works seamlessly over HTTP server AND file:// fallback.
   */
  function createSyncClient(options) {
    const opts = options || {};
    const isHttp = location.protocol === 'http:' || location.protocol === 'https:';
    const role = opts.role || 'viewer'; // 'controller' | 'viewer'
    const onState = typeof opts.onState === 'function' ? opts.onState : function () {};
    const onConnectionChange = typeof opts.onConnectionChange === 'function' ? opts.onConnectionChange : function () {};

    let state = null;
    let bc = null;
    let pollTimer = null;
    let lastRev = -1;
    let isServerConnected = false;
    let pushQueue = Promise.resolve();

    if ('BroadcastChannel' in global) {
      try {
        bc = new BroadcastChannel(CHANNEL_NAME);
        bc.onmessage = function (ev) {
          if (ev && ev.data && ev.data.type === 'STATE_UPDATE' && ev.data.state) {
            acceptIncomingState(ev.data.state);
          }
        };
      } catch (e) {
        bc = null;
      }
    }

    global.addEventListener('storage', function (ev) {
      if (ev.key === STORAGE_KEY && ev.newValue) {
        try {
          acceptIncomingState(JSON.parse(ev.newValue));
        } catch (e) {}
      }
    });

    function acceptIncomingState(incoming) {
      if (!incoming || typeof incoming !== 'object') return;
      if (state && incoming.rev && state.rev && incoming.rev < state.rev && incoming.updatedAt < state.updatedAt) {
        return;
      }
      state = incoming;
      lastRev = incoming.rev || 0;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {}
      onState(state);
    }

    async function fetchServerState() {
      if (!isHttp) return false;
      try {
        const res = await fetch('/api/state?after=' + encodeURIComponent(lastRev) + '&t=' + Date.now(), {
          cache: 'no-store'
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        if (!isServerConnected) {
          isServerConnected = true;
          onConnectionChange('server');
        }
        if (res.status === 204) return true; // unchanged
        const data = await res.json();
        if (data && data.rev !== undefined) {
          if (!state || data.rev !== state.rev || data.updatedAt !== state.updatedAt) {
            acceptIncomingState(data);
          }
        }
        return true;
      } catch (e) {
        if (isServerConnected) {
          isServerConnected = false;
          onConnectionChange('local');
        }
        return false;
      }
    }

    async function pushServerState(nextState) {
      if (!isHttp) return;
      try {
        const res = await fetch('/api/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(nextState)
        });
        if (res.ok && !isServerConnected) {
          isServerConnected = true;
          onConnectionChange('server');
        }
      } catch (e) {
        if (isServerConnected) {
          isServerConnected = false;
          onConnectionChange('local');
        }
      }
    }

    async function init() {
      // Load local cached state first for instant paint
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.live) {
            state = parsed;
            lastRev = parsed.rev || 0;
          }
        }
      } catch (e) {}

      if (isHttp) {
        const ok = await fetchServerState();
        if (!ok && !state) {
          state = createDefaultState();
        } else if (ok && (!state || !state.live)) {
          // Server had empty state
          state = createDefaultState();
          if (role === 'controller') {
            await pushServerState(state);
          }
        }
        onConnectionChange(ok ? 'server' : 'local');
        pollTimer = setInterval(fetchServerState, role === 'viewer' ? 180 : 500);
      } else {
        if (!state) {
          state = createDefaultState();
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          } catch (e) {}
        }
        onConnectionChange('file');
      }

      onState(state);
      return state;
    }

    function updateState(mutator) {
      if (!state) state = createDefaultState();
      const draft = JSON.parse(JSON.stringify(state));
      mutator(draft);
      draft.rev = (state.rev || 0) + 1;
      draft.updatedAt = Date.now();
      state = draft;
      lastRev = state.rev;

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {}

      if (bc) {
        try {
          bc.postMessage({ type: 'STATE_UPDATE', state: state });
        } catch (e) {}
      }

      onState(state);

      if (isHttp) {
        pushQueue = pushQueue.then(function () {
          return pushServerState(state);
        });
      }
      return state;
    }

    function replaceState(newState) {
      return updateState(function (draft) {
        Object.keys(draft).forEach(function (k) { delete draft[k]; });
        Object.assign(draft, newState);
      });
    }

    function getState() {
      return state;
    }

    function destroy() {
      if (pollTimer) clearInterval(pollTimer);
      if (bc) bc.close();
    }

    return {
      init: init,
      updateState: updateState,
      replaceState: replaceState,
      getState: getState,
      destroy: destroy
    };
  }

  /**
   * Compress uploaded image File to a crisp 256x256 PNG dataURL so logos
   * persist cleanly in state.json & localStorage without broken file paths.
   */
  function compressLogoFile(file, maxSize) {
    const size = maxSize || 240;
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = function (e) {
        const img = new Image();
        img.onerror = reject;
        img.onload = function () {
          const canvas = document.createElement('canvas');
          const ratio = Math.min(size / img.width, size / img.height, 1);
          canvas.width = Math.max(1, Math.round(img.width * ratio));
          canvas.height = Math.max(1, Math.round(img.height * ratio));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/png'));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Read a custom PNG scoreboard template, preserve transparency, resize only if >1920px,
   * and upload to server (/api/upload-template) when running over HTTP.
   */
  function processAndUploadTemplate(file) {
    const isHttp = location.protocol === 'http:' || location.protocol === 'https:';
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = function (e) {
        const img = new Image();
        img.onerror = reject;
        img.onload = async function () {
          const nw = img.naturalWidth || img.width;
          const nh = img.naturalHeight || img.height;
          const maxW = isHttp ? 1920 : 1200;
          const maxH = isHttp ? 1080 : 720;
          const ratio = Math.min(maxW / nw, maxH / nh, 1);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(nw * ratio));
          canvas.height = Math.max(1, Math.round(nh * ratio));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/png');

          let finalUrl = dataUrl;
          if (isHttp) {
            try {
              const res = await fetch('/api/upload-template', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ dataUrl: dataUrl })
              });
              if (res.ok) {
                const json = await res.json();
                if (json && json.url) finalUrl = json.url;
              }
            } catch (err) {}
          }

          resolve({
            imageUrl: finalUrl,
            naturalWidth: nw,
            naturalHeight: nh
          });
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  global.ScoreboardShared = {
    SPORT_PRESETS: SPORT_PRESETS,
    makeId: makeId,
    createDefaultState: createDefaultState,
    createDefaultCustomPng: createDefaultCustomPng,
    ensureCustomPngConfig: ensureCustomPngConfig,
    getTimerSeconds: getTimerSeconds,
    getShotClockSeconds: getShotClockSeconds,
    formatMMSS: formatMMSS,
    formatMinutesOnly: formatMinutesOnly,
    createSyncClient: createSyncClient,
    compressLogoFile: compressLogoFile,
    processAndUploadTemplate: processAndUploadTemplate
  };
})(window);
