/* IndexedDB Storage Layer for Large Imported Bibles & Commentaries
 * Allows storing full 66-book Bible JSON (~4-6 MB) and complete commentary sets
 * without hitting the ~5 MB localStorage quota. Falls back gracefully if unavailable.
 */
(function (global) {
  'use strict';

  var DB_NAME = 'verbum_studio_imports_v1';
  var DB_VERSION = 1;
  var STORE_NAME = 'slots';
  var SLOTS = ['full_kjv', 'full_telugu', 'telugu_fixes', 'full_comm_cache', 'niv', 'jfb', 'matthewHenry', 'macarthur', 'expositors'];
  var dbPromise = null;
  var memoryFallback = {};

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve) {
      if (!global.indexedDB) {
        resolve(null);
        return;
      }
      try {
        var req = global.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = function (e) {
          var db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = function (e) { resolve(e.target.result); };
        req.onerror = function () { resolve(null); };
      } catch (err) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  function getSlot(slotName) {
    return openDB().then(function (db) {
      if (!db) return memoryFallback[slotName] || {};
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, 'readonly');
          var req = tx.objectStore(STORE_NAME).get(slotName);
          req.onsuccess = function () { resolve(req.result || {}); };
          req.onerror = function () { resolve({}); };
        } catch (e) {
          resolve({});
        }
      });
    });
  }

  function setSlot(slotName, dataObj) {
    memoryFallback[slotName] = dataObj || {};
    return openDB().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve, reject) {
        try {
          var tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(dataObj || {}, slotName);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function (e) { reject(e.target.error || new Error('IndexedDB write failed')); };
        } catch (e) {
          reject(e);
        }
      });
    });
  }

  function clearSlot(slotName) {
    delete memoryFallback[slotName];
    return openDB().then(function (db) {
      if (!db) return true;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).delete(slotName);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) {
          resolve(false);
        }
      });
    });
  }

  function getAllSlots() {
    var result = {};
    return Promise.all(SLOTS.map(function (name) {
      return getSlot(name).then(function (data) {
        result[name] = data || {};
      });
    })).then(function () {
      return result;
    });
  }

  global.VERBUM_IDB = {
    SLOTS: SLOTS,
    getSlot: getSlot,
    setSlot: setSlot,
    clearSlot: clearSlot,
    getAllSlots: getAllSlots,
    isSupported: function () { return !!global.indexedDB; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
