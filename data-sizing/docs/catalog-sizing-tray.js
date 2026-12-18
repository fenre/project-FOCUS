// The catalog's UC-selection tray and the hand-off into the data-sizing
// tool, removed from src/scripts/05-app.js of splunk-monitoring-use-cases
// at commit 3293edf (with launchDSAFromInventory and the inventory-modal
// data-source counts). Kept for reference when FOCUS rebuilds the hand-off.

/* ─── UC Selection & DSA Integration ─── */
function _saveUCSelections() {
  try {
    if (selectedUCIds.size > 0) {
      localStorage.setItem(UC_SELECTION_STORAGE_KEY, JSON.stringify(Array.from(selectedUCIds)));
    } else {
      localStorage.removeItem(UC_SELECTION_STORAGE_KEY);
    }
  } catch (e) {}
}

function _restoreUCSelections() {
  try {
    var raw = localStorage.getItem(UC_SELECTION_STORAGE_KEY);
    if (raw) {
      var arr = JSON.parse(raw);
      if (Array.isArray(arr)) selectedUCIds = new Set(arr);
    }
  } catch (e) {}
}

function toggleUCSelection(ucId) {
  if (selectedUCIds.has(ucId)) {
    selectedUCIds.delete(ucId);
  } else {
    selectedUCIds.add(ucId);
  }
  _saveUCSelections();
  _updateSizingTray();
  var ucSelEsc = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(String(ucId)) : String(ucId).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  var lab = document.querySelector('label.uc-select-cb[data-uc-select="' + ucSelEsc + '"]');
  if (lab) {
    var cb = lab.querySelector('input[type="checkbox"]');
    if (cb) cb.checked = selectedUCIds.has(ucId);
  }
}

function clearUCSelections() {
  selectedUCIds.clear();
  _saveUCSelections();
  inventorySelections = [];
  _saveInventory();
  _updateInventoryBadge();
  selectedEquipmentId = '';
  var es = document.getElementById('equipment-select');
  var ms = document.getElementById('equipment-model-select');
  var mw = document.getElementById('equipment-model-wrap');
  if (es) es.value = '';
  _resetEquipmentModelSelect(ms);
  if (mw) mw.style.display = 'none';
  _updateSizingTray();
  document.querySelectorAll('.uc-select-cb input[type="checkbox"], .uc-tbl-cb input[type="checkbox"]').forEach(function(cb) { cb.checked = false; });
  reRender();
}

function _updateSizingTray() {
  var tray = document.getElementById('uc-sizing-tray');
  if (!tray) return;
  var count = selectedUCIds.size;
  var invCount = inventorySelections.length;
  var hasSelection = count > 0 || invCount > 0;
  tray.classList.toggle('has-selection', hasSelection);
  var countEl = tray.querySelector('.uc-sizing-tray-count');
  var estimateBtn = tray.querySelector('.uc-sizing-tray-btn.primary');
  var clearBtn = tray.querySelector('.uc-sizing-tray-btn.ghost');
  if (countEl) {
    if (hasSelection) {
      var parts = [];
      if (count > 0) parts.push(count + ' use case' + (count !== 1 ? 's' : ''));
      if (invCount > 0) parts.push(invCount + ' equipment');
      var dsaSources = buildDSASources();
      var hasDsaSources = dsaSources.size > 0;
      var ucsMapped = 0, ucsUnmapped = 0;
      var ucMap = window.DSA_UC_MAP || {};
      selectedUCIds.forEach(function(ucId) {
        if (ucMap[ucId] && ucMap[ucId].length) ucsMapped++; else ucsUnmapped++;
      });
      var summary = parts.join(' + ') + ' selected';
      if (hasDsaSources) {
        summary += ' \u2014 ' + dsaSources.size + ' data source' + (dsaSources.size !== 1 ? 's' : '') + ' for sizing';
      }
      countEl.textContent = summary;
      if (!hasDsaSources && count > 0 && invCount === 0) {
        _appendSizingHintSpan(countEl, function(span) {
          span.appendChild(document.createTextNode('These use cases don\u2019t have data sources mapped yet. Add equipment via '));
          span.appendChild(_makeInventoryLink('My Equipment'));
          span.appendChild(document.createTextNode(' to include data sources, or open the '));
          var aDs = document.createElement('a');
          aDs.href = _dataSizingURL('');
          aDs.target = '_blank';
          aDs.style.color = 'var(--brand-green)';
          aDs.style.textDecoration = 'underline';
          aDs.textContent = 'Data Sizing Tool';
          span.appendChild(aDs);
          span.appendChild(document.createTextNode(' to select industrial data sources directly.'));
        });
      } else if (ucsUnmapped > 0 && hasDsaSources) {
        _appendSizingHintSpan(countEl, function(span) {
          span.appendChild(document.createTextNode(
            ucsUnmapped + ' of ' + count + ' selected use case' + (count !== 1 ? 's' : '') +
            ' don\u2019t have data sources mapped. ' +
            'Their data volume can be estimated by adding relevant equipment in '
          ));
          span.appendChild(_makeInventoryLink('My Equipment'));
          span.appendChild(document.createTextNode('.'));
        });
      }
    } else {
      countEl.textContent = 'Select use cases or inventory to estimate data sizing';
    }
  }
  if (estimateBtn) {
    var dsaCheck = buildDSASources();
    estimateBtn.disabled = dsaCheck.size === 0;
    estimateBtn.title = dsaCheck.size === 0
      ? 'No data sources mapped to your selections. Add equipment via My Equipment to enable sizing.'
      : 'Open Data Sizing Assessment with ' + dsaCheck.size + ' data sources';
  }
  if (clearBtn) clearBtn.style.display = hasSelection ? '' : 'none';
}

function buildDSASources() {
  var dsaSet = new Set();
  var eqMap = window.DSA_EQUIPMENT_MAP || {};
  var ucMap = window.DSA_UC_MAP || {};
  inventorySelections.forEach(function(eqId) {
    var sources = eqMap[eqId];
    if (sources) sources.forEach(function(s) { dsaSet.add(s); });
  });
  selectedUCIds.forEach(function(ucId) {
    var sources = ucMap[ucId];
    if (sources) sources.forEach(function(s) { dsaSet.add(s); });
  });
  return dsaSet;
}

function launchDSAEstimate() {
  var dsaSources = buildDSASources();
  var params = [];
  if (dsaSources.size > 0) {
    params.push('sources=' + Array.from(dsaSources).join(','));
  }
  if (inventorySelections.length > 0) {
    params.push('equipment=' + inventorySelections.join(','));
  }
  if (dsaSources.size === 0) {
    var msg = 'No data sources could be mapped from your current selections.\n\n';
    if (selectedUCIds.size > 0 && inventorySelections.length === 0) {
      msg += 'The selected use cases don\u2019t have specific data sources linked. '
        + 'To get a data volume estimate:\n\n'
        + '1. Click "My Equipment" and select the equipment in your environment\n'
        + '2. Or open the Data Sizing Tool directly to browse all ' + '206+ data sources';
    } else {
      msg += 'Add equipment via "My Equipment" or select use cases that have data sources mapped.';
    }
    alert(msg);
    return;
  }
  window.open(_dataSizingURL(params.join('&')), '_blank');
}

