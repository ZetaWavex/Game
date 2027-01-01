(function () {
  'use strict';

  var FALLBACK = {
    versionCode: 1,
    versionName: '1.0.0',
    downloadUrl: 'release/app-release.apk',
    notes: '首个发布版本',
    history: []
  };

  function formatSize(bytes) {
    if (typeof bytes !== 'number' || !isFinite(bytes) || bytes <= 0) return '';
    var units = ['B', 'KB', 'MB', 'GB'];
    var i = 0;
    var value = bytes;
    while (value >= 1024 && i < units.length - 1) {
      value /= 1024;
      i += 1;
    }
    return (i === 0 ? value : value.toFixed(value >= 100 ? 0 : 1)) + ' ' + units[i];
  }

  function formatDate(input) {
    if (!input) return '';
    var date = new Date(input);
    if (isNaN(date.getTime())) return '';
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function setField(name, value) {
    if (!value) return;
    var nodes = document.querySelectorAll('[data-field="' + name + '"]');
    for (var i = 0; i < nodes.length; i += 1) {
      nodes[i].textContent = value;
    }
  }

  function buildTimeline(item) {
    var li = document.createElement('li');
    li.className = 'timeline-item';

    var dot = document.createElement('span');
    dot.className = 'timeline-dot';
    dot.setAttribute('aria-hidden', 'true');

    var body = document.createElement('div');
    body.className = 'timeline-body';

    var head = document.createElement('div');
    head.className = 'timeline-head';

    var title = document.createElement('h3');
    title.textContent = 'v' + (item.versionName || '');
    head.appendChild(title);

    if (item.isLatest) {
      var tag = document.createElement('span');
      tag.className = 'timeline-tag';
      tag.textContent = '最新';
      head.appendChild(tag);
    }

    var date = formatDate(item.date);
    if (date) {
      var dateNode = document.createElement('span');
      dateNode.className = 'timeline-date';
      dateNode.textContent = date;
      head.appendChild(dateNode);
    }

    body.appendChild(head);

    var notes = Array.isArray(item.notes) ? item.notes : [];
    if (notes.length) {
      var list = document.createElement('ul');
      list.className = 'timeline-notes';
      notes.forEach(function (note) {
        var entry = document.createElement('li');
        entry.textContent = note;
        list.appendChild(entry);
      });
      body.appendChild(list);
    }

    li.appendChild(dot);
    li.appendChild(body);
    return li;
  }

  function renderHistory(history) {
    var container = document.querySelector('[data-changelog]');
    if (!container || !Array.isArray(history) || !history.length) return;
    container.textContent = '';
    history.forEach(function (item) {
      container.appendChild(buildTimeline(item));
    });
  }

  function applyDownload(url) {
    if (!url) return;
    var links = document.querySelectorAll('[data-download]');
    for (var i = 0; i < links.length; i += 1) {
      links[i].setAttribute('href', url);
    }
  }

  function showToast(message) {
    var toast = document.querySelector('[data-toast]');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy') ? resolve() : reject(new Error('copy failed'));
      } catch (error) {
        reject(error);
      } finally {
        document.body.removeChild(area);
      }
    });
  }

  function bindCopy() {
    var button = document.querySelector('[data-copy]');
    if (!button) return;
    button.addEventListener('click', function () {
      var link = document.querySelector('[data-download]');
      var url = link ? link.href : window.location.href;
      copyText(url).then(function () {
        showToast('下载链接已复制');
      }).catch(function () {
        showToast('复制失败，请手动复制');
      });
    });
  }

  function bindReveal() {
    var items = document.querySelectorAll('.reveal');
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) {
      for (var i = 0; i < items.length; i += 1) items[i].classList.add('is-visible');
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -8% 0px' });
    for (var j = 0; j < items.length; j += 1) observer.observe(items[j]);
  }

  function renderMeta(payload) {
    setField('versionName', payload.versionName);
    setField('notes', payload.notes);
    applyDownload(payload.downloadUrl);

    var size = formatSize(payload.apkSize);
    var pill = document.querySelector('[data-size]');
    if (pill) {
      if (size) {
        pill.textContent = size;
        pill.hidden = false;
      } else {
        pill.remove();
      }
    }

    var history = payload.history;
    if (Array.isArray(history) && history.length) {
      history[0].isLatest = true;
      renderHistory(history);
    }
  }

  function fetchJson(url) {
    return fetch(url, { cache: 'no-store', headers: { Accept: 'application/json' } })
      .then(function (response) {
        if (!response.ok) throw new Error('bad status ' + response.status);
        return response.text();
      })
      .then(function (text) {
        var trimmed = text.trim();
        if (trimmed.charAt(0) !== '{') throw new Error('not json');
        return JSON.parse(trimmed);
      });
  }

  function loadVersion() {
    fetchJson('version.php')
      .catch(function () {
        return fetchJson('version.json');
      })
      .then(function (payload) {
        renderMeta(Object.assign({}, FALLBACK, payload));
      })
      .catch(function () {
        renderMeta(FALLBACK);
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindReveal();
    bindCopy();
    loadVersion();
  });
}());