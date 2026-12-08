(() => {
  'use strict';

  const STORAGE_KEY_DATA = 'burden_calc_stored_data_v4';
  const STORAGE_KEY_INPUTS = 'burden_calc_inputs_v2';
  const STORAGE_KEY_PARAMS = 'burden_calc_params_v2';

  const ELEMENTS = [
    'Cr2O3',
    'FeO',
    'Fe2O3',
    'SiO2',
    'MgO',
    'Al2O3',
    'CaO',
    'P',
    'S',
    'FC',
    'ASH'
  ];

  const ASH_OXIDE_ELEMENTS = new Set([
    'Cr2O3',
    'FeO',
    'Fe2O3',
    'SiO2',
    'MgO',
    'Al2O3',
    'CaO'
  ]);

  // Stoichiometric factors matching CCP-1 Charge Calculation Sheet
  const F_CR_IN_CR2O3 = 104 / 152;
  const F_FE_IN_FEO = 56 / 72;
  const F_FE_IN_FE2O3 = 112 / 160;
  const F_SI_IN_SIO2 = 28 / 60;
  const F_SIO2_FROM_SI = 60 / 28;

  // Carbon reduction stoichiometric factors
  const F_C_FOR_CR2O3 = 36 / 152;
  const F_C_FOR_FEO = 12 / 72;
  const F_C_FOR_FE2O3 = 36 / 160;
  const F_C_FOR_SI = 24 / 28;

  // Stored data from Prompt 1 (default)
  const DEFAULT_MATERIALS = [
    {
      id: 'smc_hmg_bqt',
      name: 'SMC HMG BQT',
      grade: 'HMG',
      category: 'ore',
      composition: {
        Cr2O3: 40.9, FeO: 16.3, Fe2O3: 0, SiO2: 8.3, MgO: 13.3,
        Al2O3: 8.9, CaO: 3.1, P: 0.011, S: 0.075, FC: 0, ASH: 0
      }
    },
    {
      id: 'lg_bqt',
      name: 'LG BQT',
      grade: 'LG',
      category: 'ore',
      composition: {
        Cr2O3: 31.8, FeO: 22.7, Fe2O3: 0, SiO2: 10.3, MgO: 10,
        Al2O3: 10.5, CaO: 3.1, P: 0.014, S: 0.075, FC: 0, ASH: 0
      }
    },
    {
      id: 'lg_fbl',
      name: 'LG FBL',
      grade: 'LG',
      category: 'ore',
      composition: {
        Cr2O3: 30.9, FeO: 24, Fe2O3: 0, SiO2: 9.7, MgO: 8.9,
        Al2O3: 16.5, CaO: 1.1, P: 0.013, S: 0, FC: 0, ASH: 0
      }
    },
    {
      id: 'mcm_chips',
      name: 'MCM CHIPS',
      grade: 'LMG',
      category: 'ore',
      composition: {
        Cr2O3: 43.8, FeO: 12.6, Fe2O3: 0, SiO2: 10.2, MgO: 18.1,
        Al2O3: 8.4, CaO: 2.5, P: 0.007, S: 0, FC: 0, ASH: 0
      }
    },
    {
      id: 'mcm_lumps',
      name: 'MCM LUMPS',
      grade: 'LMG',
      category: 'ore',
      composition: {
        Cr2O3: 46.1, FeO: 12.3, Fe2O3: 0, SiO2: 9.4, MgO: 18.3,
        Al2O3: 8.5, CaO: 2, P: 0.007, S: 0, FC: 0, ASH: 0
      }
    },
    {
      id: 'blg_bqt',
      name: 'BLG BQT',
      grade: 'BLG',
      category: 'ore',
      composition: {
        Cr2O3: 30.8, FeO: 20.1, Fe2O3: 0, SiO2: 10.6, MgO: 9.7,
        Al2O3: 12.6, CaO: 4.2, P: 0.015, S: 0, FC: 0, ASH: 0
      }
    },
    {
      id: 'anth_coal',
      name: 'ANTH COAL',
      grade: '',
      category: 'reductant',
      composition: {
        Cr2O3: 0, FeO: 9.8, Fe2O3: 0, SiO2: 50.4, MgO: 3.2,
        Al2O3: 26.9, CaO: 2.5, P: 0.005, S: 0.81, FC: 90.2, ASH: 4.4
      }
    },
    {
      id: 'met_coke',
      name: 'MET COKE',
      grade: '',
      category: 'reductant',
      composition: {
        Cr2O3: 0, FeO: 8.25, Fe2O3: 0, SiO2: 55.8, MgO: 1.2,
        Al2O3: 24.2, CaO: 2.9, P: 0.008, S: 0.68, FC: 85.4, ASH: 12.5
      }
    },
    {
      id: 'semi_coke',
      name: 'SEMI COKE',
      grade: '',
      category: 'reductant',
      composition: {
        Cr2O3: 0, FeO: 15.12, Fe2O3: 0, SiO2: 40.5, MgO: 3,
        Al2O3: 19.4, CaO: 17.1, P: 0.007, S: 0.042, FC: 86.5, ASH: 7.9
      }
    },
    {
      id: 'quarzite',
      name: 'QUARZITE',
      grade: '',
      category: 'flux',
      composition: {
        Cr2O3: 0, FeO: 0, Fe2O3: 0, SiO2: 97.8, MgO: 0,
        Al2O3: 0, CaO: 0, P: 0.009, S: 0, FC: 0, ASH: 0
      }
    },
    {
      id: 'bauzite',
      name: 'BAUZITE',
      grade: '',
      category: 'flux',
      composition: {
        Cr2O3: 0, FeO: 0, Fe2O3: 9.6, SiO2: 3.3, MgO: 0,
        Al2O3: 54.1, CaO: 0, P: 0.027, S: 0, FC: 0, ASH: 0
      }
    },
    {
      id: 'iron_ore',
      name: 'IRON ORE',
      grade: '',
      category: 'flux',
      composition: {
        Cr2O3: 0, FeO: 0, Fe2O3: 72.1, SiO2: 5.2, MgO: 0,
        Al2O3: 5.1, CaO: 0, P: 0.028, S: 0, FC: 0, ASH: 0
      }
    },
    {
      id: 'gas_cutting',
      name: 'GAS CUTTING',
      grade: '',
      category: 'flux',
      composition: {
        Cr2O3: 0, FeO: 84.04, Fe2O3: 0, SiO2: 4.9, MgO: 0,
        Al2O3: 0, CaO: 0, P: 0.043, S: 0, FC: 0, ASH: 0
      }
    }
  ];

  // Exact assays from printed sheet AF-30 R2 (differs on BLG BQT FeO 20.1, MET COKE SiO2 55.8 / CaO 2.9, GAS CUTTING FeO 84.04)
  const AF30_ASSAY_OVERRIDES = {
    blg_bqt: { FeO: 20.1 },
    met_coke: { SiO2: 55.8, CaO: 2.9 },
    gas_cutting: { FeO: 84.04 }
  };

  // Exact quantities from printed sheet AF-30 R2
  const AF30_WEIGHTS = {
    smc_hmg_bqt: 260,
    lg_bqt: 0,
    lg_fbl: 100,
    mcm_chips: 70,
    mcm_lumps: 450,
    blg_bqt: 120,
    anth_coal: 0,
    met_coke: 190,
    semi_coke: 20,
    quarzite: 46,
    bauzite: 72,
    iron_ore: 0,
    gas_cutting: 30
  };

  const DEFAULT_PARAMS = {
    crRec: 90,
    feRec: 93,
    pFume: 10,
    pRec: 80,
    sFume: 60,
    sRec: 10,
    alloyCrFe: 88,
    alloyC: 7.5,
    alloySi: 3.5,
    slagSiO2: 30
  };

  let materials = loadMaterials();
  let weights = loadWeights();
  let params = loadParams();
  let isEditingStored = false;

  // DOM Elements
  const tabBtns = document.querySelectorAll('.tab-btn');
  const panels = {
    home: document.getElementById('panel-home'),
    stored: document.getElementById('panel-stored')
  };

  const metaDateInput = document.getElementById('meta-date');
  const oreInputBody = document.getElementById('ore-input-body');
  const fluxInputBody = document.getElementById('flux-input-body');
  const reductantInputBody = document.getElementById('reductant-input-body');

  const totalOreBadge = document.getElementById('total-ore-badge');
  const totalFluxBadge = document.getElementById('total-flux-badge');
  const totalReductantBadge = document.getElementById('total-reductant-badge');

  const ashBasisToggle = document.getElementById('ash-basis-toggle');
  const calcTableBody = document.getElementById('calc-table-body');
  const calcTableFoot = document.getElementById('calc-table-foot');

  const ratioBasicity = document.getElementById('ratio-basicity');
  const ratioMgoAl2o3 = document.getElementById('ratio-mgo-al2o3');
  const ratioFcAlloy = document.getElementById('ratio-fc-alloy');
  const ratioSlagAlloy = document.getElementById('ratio-slag-alloy');
  const ratioFcOre = document.getElementById('ratio-fc-ore');
  const ratioOreRate = document.getElementById('ratio-ore-rate');

  const carbonControlBody = document.getElementById('carbon-control-body');
  const siliconControlBody = document.getElementById('silicon-control-body');
  const reductantMixBody = document.getElementById('reductant-mix-body');
  const pContribBody = document.getElementById('p-contrib-body');
  const productSpecBody = document.getElementById('product-spec-body');

  const storedTableHead = document.getElementById('stored-table-head');
  const storedTableBody = document.getElementById('stored-table-body');
  const storedModeNote = document.getElementById('stored-mode-note');
  const btnToggleEdit = document.getElementById('btn-toggle-edit');
  const btnLoadAf30Assays = document.getElementById('btn-load-af30-assays');
  const btnResetStored = document.getElementById('btn-reset-stored');

  const btnLoadSample = document.getElementById('btn-load-sample');
  const btnClearInputs = document.getElementById('btn-clear-inputs');
  const btnPrint = document.getElementById('btn-print');
  const btnExportCsv = document.getElementById('btn-export-csv');

  const paramInputs = {
    crRec: document.getElementById('param-cr-rec'),
    feRec: document.getElementById('param-fe-rec'),
    pFume: document.getElementById('param-p-fume'),
    pRec: document.getElementById('param-p-rec'),
    sFume: document.getElementById('param-s-fume'),
    sRec: document.getElementById('param-s-rec'),
    alloyCrFe: document.getElementById('param-alloy-crfe'),
    alloyC: document.getElementById('param-alloy-c'),
    alloySi: document.getElementById('param-alloy-si'),
    slagSiO2: document.getElementById('param-slag-sio2')
  };

  function cloneDefaultMaterials() {
    return JSON.parse(JSON.stringify(DEFAULT_MATERIALS));
  }

  function loadMaterials() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_DATA);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (_) {
      // Ignore storage error
    }
    return cloneDefaultMaterials();
  }

  function saveMaterials() {
    try {
      localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(materials));
    } catch (_) {
      // Ignore storage error
    }
  }

  function loadWeights() {
    const base = {};
    DEFAULT_MATERIALS.forEach((m) => {
      base[m.id] = 0;
    });
    try {
      const raw = localStorage.getItem(STORAGE_KEY_INPUTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        Object.keys(base).forEach((id) => {
          const val = Number(parsed[id]);
          if (Number.isFinite(val) && val >= 0) {
            base[id] = val;
          }
        });
      }
    } catch (_) {
      // Ignore storage error
    }
    return base;
  }

  function saveWeights() {
    try {
      localStorage.setItem(STORAGE_KEY_INPUTS, JSON.stringify(weights));
    } catch (_) {
      // Ignore storage error
    }
  }

  function loadParams() {
    const base = { ...DEFAULT_PARAMS };
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PARAMS);
      if (raw) {
        const parsed = JSON.parse(raw);
        Object.keys(base).forEach((k) => {
          const val = Number(parsed[k]);
          if (Number.isFinite(val) && val >= 0) {
            base[k] = val;
          }
        });
      }
    } catch (_) {
      // Ignore storage error
    }
    return base;
  }

  function saveParams() {
    try {
      localStorage.setItem(STORAGE_KEY_PARAMS, JSON.stringify(params));
    } catch (_) {
      // Ignore storage error
    }
  }

  function syncParamInputs() {
    Object.entries(paramInputs).forEach(([key, inp]) => {
      inp.value = params[key];
    });
  }

  function fmt(num, decimals = 2) {
    if (!Number.isFinite(num)) return '0.00';
    return num.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function fmtCompact(num) {
    if (!Number.isFinite(num) || num === 0) return '0';
    return String(Number(num.toFixed(4)));
  }

  function getFluxAssayHint(mat) {
    const parts = [];
    if (mat.composition.FeO > 0) parts.push(`FeO ${fmtCompact(mat.composition.FeO)}%`);
    if (mat.composition.Fe2O3 > 0) parts.push(`Fe2O3 ${fmtCompact(mat.composition.Fe2O3)}%`);
    if (mat.composition.SiO2 > 0) parts.push(`SiO2 ${fmtCompact(mat.composition.SiO2)}%`);
    if (mat.composition.Al2O3 > 0) parts.push(`Al2O3 ${fmtCompact(mat.composition.Al2O3)}%`);
    if (parts.length === 0 && mat.composition.P > 0) {
      parts.push(`P ${fmtCompact(mat.composition.P)}%`);
    }
    return parts.join(', ') || '—';
  }

  function createWeightInput(mat) {
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.step = 'any';
    input.className = 'weight-input' + (weights[mat.id] > 0 ? ' nonzero' : '');
    input.dataset.matId = mat.id;
    input.value = weights[mat.id] > 0 ? weights[mat.id] : '';
    input.placeholder = '0';
    input.setAttribute('aria-label', `${mat.name} quantity in kg`);

    input.addEventListener('input', () => {
      const val = parseFloat(input.value);
      weights[mat.id] = Number.isFinite(val) && val >= 0 ? val : 0;
      input.classList.toggle('nonzero', weights[mat.id] > 0);
      saveWeights();
      renderCalculations();
    });

    return input;
  }

  function renderInputTables() {
    oreInputBody.innerHTML = '';
    fluxInputBody.innerHTML = '';
    reductantInputBody.innerHTML = '';

    materials.forEach((mat) => {
      const tr = document.createElement('tr');
      const input = createWeightInput(mat);

      if (mat.category === 'ore') {
        tr.innerHTML = `
          <td class="mat-name">${mat.name}</td>
          <td><span class="grade-tag">${mat.grade || '—'}</span></td>
          <td class="num">${fmtCompact(mat.composition.Cr2O3)}</td>
          <td class="num">${fmtCompact(mat.composition.FeO)}</td>
          <td class="num"></td>
        `;
        tr.lastElementChild.appendChild(input);
        oreInputBody.appendChild(tr);
      } else if (mat.category === 'flux') {
        tr.innerHTML = `
          <td class="mat-name">${mat.name}</td>
          <td class="assay-hint">${getFluxAssayHint(mat)}</td>
          <td class="num"></td>
        `;
        tr.lastElementChild.appendChild(input);
        fluxInputBody.appendChild(tr);
      } else if (mat.category === 'reductant') {
        tr.innerHTML = `
          <td class="mat-name">${mat.name}</td>
          <td class="num">${fmtCompact(mat.composition.FC)}</td>
          <td class="num">${fmtCompact(mat.composition.ASH)}</td>
          <td class="num">${fmtCompact(mat.composition.S)}</td>
          <td class="num"></td>
        `;
        tr.lastElementChild.appendChild(input);
        reductantInputBody.appendChild(tr);
      }
    });
  }

  function computeMaterialDetail(mat, weightKg, ashBasisOxides) {
    const comp = mat.composition;
    const ashFactor =
      mat.category === 'reductant' && ashBasisOxides ? (comp.ASH || 0) / 100 : 1;

    const getOxideKg = (el) => {
      const pct = comp[el] || 0;
      if (mat.category === 'reductant' && ashBasisOxides && ASH_OXIDE_ELEMENTS.has(el)) {
        return weightKg * ashFactor * (pct / 100);
      }
      return weightKg * (pct / 100);
    };

    const Cr2O3 = getOxideKg('Cr2O3');
    const FeO = getOxideKg('FeO');
    const Fe2O3 = getOxideKg('Fe2O3');
    const MgO = getOxideKg('MgO');
    const SiO2 = getOxideKg('SiO2');
    const Al2O3 = getOxideKg('Al2O3');
    const CaO = getOxideKg('CaO');
    const P = weightKg * ((comp.P || 0) / 100);
    const S = weightKg * ((comp.S || 0) / 100);
    const FC = weightKg * ((comp.FC || 0) / 100);
    const ASH = weightKg * ((comp.ASH || 0) / 100);

    const Cr = Cr2O3 * F_CR_IN_CR2O3;
    const Fe = FeO * F_FE_IN_FEO + Fe2O3 * F_FE_IN_FE2O3;
    const Si = SiO2 * F_SI_IN_SIO2;

    return {
      weight: weightKg,
      Cr,
      Cr2O3,
      Fe,
      FeO,
      Fe2O3,
      MgO,
      Si,
      SiO2,
      Al2O3,
      CaO,
      P,
      S,
      FC,
      ASH
    };
  }

  function emptyBucket() {
    return {
      weight: 0,
      Cr: 0,
      Cr2O3: 0,
      Fe: 0,
      FeO: 0,
      Fe2O3: 0,
      MgO: 0,
      Si: 0,
      SiO2: 0,
      Al2O3: 0,
      CaO: 0,
      P: 0,
      S: 0,
      FC: 0,
      ASH: 0
    };
  }

  function addBucket(target, item) {
    Object.keys(target).forEach((k) => {
      target[k] += item[k] || 0;
    });
  }

  function computeFullSheet() {
    const ashBasisOxides = ashBasisToggle.checked;
    // Order matching CCP-1 sheet: Ores, Reductants, Fluxes
    const orderedMats = [
      ...materials.filter((m) => m.category === 'ore'),
      ...materials.filter((m) => m.category === 'reductant'),
      ...materials.filter((m) => m.category === 'flux')
    ];

    const subtotals = {
      ore: emptyBucket(),
      reductant: emptyBucket(),
      flux: emptyBucket()
    };
    const total = emptyBucket();

    const rows = orderedMats.map((mat) => {
      const w = weights[mat.id] || 0;
      const d = computeMaterialDetail(mat, w, ashBasisOxides);
      addBucket(subtotals[mat.category], d);
      addBucket(total, d);
      return { mat, d };
    });

    // Fume Loss & Balance
    const pFumeRate = params.pFume / 100;
    const sFumeRate = params.sFume / 100;
    const pFume = total.P * pFumeRate;
    const sFume = total.S * sFumeRate;

    const balance = {
      ...total,
      P: total.P - pFume,
      S: total.S - sFume
    };

    // Recoveries & Partition
    const crRec = params.crRec / 100;
    const feRec = params.feRec / 100;
    const pRec = Math.min(params.pRec / 100, Math.max(0, 1 - pFumeRate));
    const sRec = Math.min(params.sRec / 100, Math.max(0, 1 - sFumeRate));
    const pSlagRate = Math.max(0, 1 - pFumeRate - pRec);
    const sSlagRate = Math.max(0, 1 - sFumeRate - sRec);

    const crAlloy = balance.Cr * crRec;
    const feAlloy = balance.Fe * feRec;
    const alloyCrFeRatioTarget = (params.alloyCrFe || 88) / 100;
    const totalAlloy = alloyCrFeRatioTarget > 0 ? (crAlloy + feAlloy) / alloyCrFeRatioTarget : 0;

    const siAlloy = totalAlloy * (params.alloySi / 100);
    const cAlloy = totalAlloy * (params.alloyC / 100);
    const pAlloy = total.P * pRec;
    const sAlloy = total.S * sRec;

    const sio2ReducedForAlloy = siAlloy * F_SIO2_FROM_SI;
    const sio2Slag = Math.max(0, balance.SiO2 - sio2ReducedForAlloy);

    const slag = {
      Cr2O3: balance.Cr2O3 * (1 - crRec),
      FeO: balance.FeO * (1 - feRec),
      Fe2O3: balance.Fe2O3 * (1 - feRec),
      MgO: balance.MgO,
      SiO2: sio2Slag,
      Al2O3: balance.Al2O3,
      CaO: balance.CaO,
      P: total.P * pSlagRate,
      S: total.S * sSlagRate
    };
    const totalSlag =
      slag.Cr2O3 +
      slag.FeO +
      slag.Fe2O3 +
      slag.MgO +
      slag.SiO2 +
      slag.Al2O3 +
      slag.CaO +
      slag.P +
      slag.S;

    // Ratios
    const basicity = slag.SiO2 > 0 ? (slag.MgO + slag.CaO) / slag.SiO2 : null;
    const mgoAl2o3 = slag.Al2O3 > 0 ? slag.MgO / slag.Al2O3 : null;
    const slagAlloyRatio = totalAlloy > 0 ? totalSlag / totalAlloy : null;
    const fcPerTonAlloy = totalAlloy > 0 ? (total.FC / totalAlloy) * 1000 : null;
    const fcPerTonOre = subtotals.ore.weight > 0 ? (total.FC / subtotals.ore.weight) * 1000 : null;
    const oreRate = totalAlloy > 0 ? (subtotals.ore.weight / totalAlloy) * 1000 : null;

    // Carbon Control
    const fcReqCr2O3 = balance.Cr2O3 * crRec * F_C_FOR_CR2O3;
    const fcReqFeO = balance.FeO * feRec * F_C_FOR_FEO;
    const fcReqFe2O3 = balance.Fe2O3 * feRec * F_C_FOR_FE2O3;
    const fcReqSiO2 = siAlloy * F_C_FOR_SI;
    const fcReqAlloy = cAlloy;
    const fcReqTotal = fcReqCr2O3 + fcReqFeO + fcReqFe2O3 + fcReqSiO2 + fcReqAlloy;
    const fcInPct = fcReqTotal > 0 ? (total.FC / fcReqTotal) * 100 : null;

    // Silicon Control
    const nonSio2Slag = totalSlag - slag.SiO2;
    const targetSlagSiO2Frac = params.slagSiO2 / 100;
    const sio2ReqSlag =
      targetSlagSiO2Frac > 0 && targetSlagSiO2Frac < 1
        ? nonSio2Slag * (targetSlagSiO2Frac / (1 - targetSlagSiO2Frac))
        : 0;
    const sio2ReqAlloy = sio2ReducedForAlloy;
    const sio2ReqTotal = sio2ReqSlag + sio2ReqAlloy;
    const sio2InPct = sio2ReqTotal > 0 ? (balance.SiO2 / sio2ReqTotal) * 100 : null;

    // Alloy percentages
    const alloyPct = {
      Cr: totalAlloy > 0 ? (crAlloy / totalAlloy) * 100 : 0,
      Fe: totalAlloy > 0 ? (feAlloy / totalAlloy) * 100 : 0,
      Si: totalAlloy > 0 ? (siAlloy / totalAlloy) * 100 : 0,
      P: totalAlloy > 0 ? (pAlloy / totalAlloy) * 100 : 0,
      S: totalAlloy > 0 ? (sAlloy / totalAlloy) * 100 : 0,
      C: totalAlloy > 0 ? (cAlloy / totalAlloy) * 100 : 0
    };

    return {
      rows,
      subtotals,
      total,
      pFume,
      sFume,
      balance,
      slag,
      totalSlag,
      crAlloy,
      feAlloy,
      siAlloy,
      pAlloy,
      sAlloy,
      cAlloy,
      totalAlloy,
      alloyPct,
      basicity,
      mgoAl2o3,
      slagAlloyRatio,
      fcPerTonAlloy,
      fcPerTonOre,
      oreRate,
      carbonControl: {
        fcReqCr2O3,
        fcReqFeO,
        fcReqFe2O3,
        fcReqSiO2,
        fcReqAlloy,
        fcReqTotal,
        fcIn: total.FC,
        fcInPct
      },
      siliconControl: {
        sio2ReqSlag,
        sio2ReqAlloy,
        sio2ReqTotal,
        sio2In: balance.SiO2,
        sio2InPct
      }
    };
  }

  function renderCalculations() {
    const res = computeFullSheet();
    const { rows, subtotals, total, pFume, sFume, balance, slag, totalSlag, totalAlloy, alloyPct } = res;

    // Update Input Badges
    totalOreBadge.textContent = `${fmt(subtotals.ore.weight)} kg`;
    totalFluxBadge.textContent = `${fmt(subtotals.flux.weight)} kg`;
    totalReductantBadge.textContent = `${fmt(subtotals.reductant.weight)} kg`;

    // Body rows (show all 13 materials like CCP-1 sheet; dim zero-quantity rows)
    calcTableBody.innerHTML = '';
    rows.forEach(({ mat, d }) => {
      const dotCls =
        mat.category === 'ore' ? 'dot-ore' : mat.category === 'reductant' ? 'dot-red' : 'dot-flux';
      const tr = document.createElement('tr');
      if (d.weight <= 0) tr.className = 'row-zero-qty';
      tr.innerHTML = `
        <td class="sticky-col mat-name"><span class="rm-dot ${dotCls}"></span>${mat.name}</td>
        <td class="num">${fmt(d.weight, 0)}</td>
        <td class="num">${fmt(d.Cr, 1)}</td>
        <td class="num">${fmt(d.Cr2O3, 1)}</td>
        <td class="num">${fmt(d.Fe, 1)}</td>
        <td class="num">${fmt(d.FeO, 1)}</td>
        <td class="num">${fmt(d.Fe2O3, 1)}</td>
        <td class="num">${fmt(d.MgO, 1)}</td>
        <td class="num">${fmt(d.Si, 1)}</td>
        <td class="num">${fmt(d.SiO2, 1)}</td>
        <td class="num">${fmt(d.Al2O3, 1)}</td>
        <td class="num">${fmt(d.CaO, 1)}</td>
        <td class="num">${fmt(d.P, 3)}</td>
        <td class="num">${fmt(d.S, 3)}</td>
        <td class="num">${fmt(d.FC, 1)}</td>
      `;
      calcTableBody.appendChild(tr);
    });

    // Footer rows: TOTAL, Mix. Mat., Cr. Ore, Fume Loss, BALANCE, TO SLAG, % of slag, TO ALLOY, % of alloy
    calcTableFoot.innerHTML = '';

    const mixCrFeOx = total.Cr2O3 + total.FeO + total.Fe2O3;
    const mixCrFe = total.Cr + total.Fe;
    const mixCrFeRatio = total.Fe > 0 ? total.Cr / total.Fe : null;

    const oreCrFeOx = subtotals.ore.Cr2O3 + subtotals.ore.FeO + subtotals.ore.Fe2O3;
    const oreCrFe = subtotals.ore.Cr + subtotals.ore.Fe;
    const oreCrFeRatio = subtotals.ore.Fe > 0 ? subtotals.ore.Cr / subtotals.ore.Fe : null;

    const addFootRow = (cls, cellsHtml) => {
      const tr = document.createElement('tr');
      tr.className = cls;
      tr.innerHTML = cellsHtml;
      calcTableFoot.appendChild(tr);
    };

    // TOTAL
    addFootRow(
      'row-total',
      `
      <td class="sticky-col">TOTAL (Ore: ${fmt(subtotals.ore.weight, 0)} kg)</td>
      <td class="num" title="Total Mix Weight">${fmt(total.weight, 0)}</td>
      <td class="num">${fmt(total.Cr, 1)}</td>
      <td class="num">${fmt(total.Cr2O3, 1)}</td>
      <td class="num">${fmt(total.Fe, 1)}</td>
      <td class="num">${fmt(total.FeO, 1)}</td>
      <td class="num">${fmt(total.Fe2O3, 1)}</td>
      <td class="num">${fmt(total.MgO, 1)}</td>
      <td class="num">${fmt(total.Si, 1)}</td>
      <td class="num">${fmt(total.SiO2, 1)}</td>
      <td class="num">${fmt(total.Al2O3, 1)}</td>
      <td class="num">${fmt(total.CaO, 1)}</td>
      <td class="num">${fmt(total.P, 3)}</td>
      <td class="num">${fmt(total.S, 3)}</td>
      <td class="num">${fmt(total.FC, 1)}</td>
    `
    );

    // Mix. Mat. & Cr. Ore summary rows
    addFootRow(
      'row-mix-summary',
      `
      <td class="sticky-col">Mix. Mat.</td>
      <td class="num">${fmt(total.weight, 0)}</td>
      <td class="num" colspan="2">Cr2O3+FeO(+Fe2O3): <strong>${fmt(mixCrFeOx, 0)}</strong></td>
      <td class="num" colspan="2">Cr+Fe: <strong>${fmt(mixCrFe, 0)}</strong></td>
      <td class="num" colspan="2">Cr/Fe: <strong>${mixCrFeRatio !== null ? fmt(mixCrFeRatio, 2) : '—'}</strong></td>
      <td class="num" colspan="7"></td>
    `
    );

    addFootRow(
      'row-mix-summary',
      `
      <td class="sticky-col">Cr. Ore</td>
      <td class="num">${fmt(subtotals.ore.weight, 0)}</td>
      <td class="num" colspan="2">Cr2O3+FeO: <strong>${fmt(oreCrFeOx, 0)}</strong></td>
      <td class="num" colspan="2">Cr+Fe: <strong>${fmt(oreCrFe, 0)}</strong></td>
      <td class="num" colspan="2">Cr/Fe: <strong>${oreCrFeRatio !== null ? fmt(oreCrFeRatio, 2) : '—'}</strong></td>
      <td class="num" colspan="7"></td>
    `
    );

    // Fume Loss
    addFootRow(
      'row-fume',
      `
      <td class="sticky-col">Fume Loss (% Assumed)</td>
      <td class="num"></td>
      <td class="num" colspan="10"></td>
      <td class="num">${fmt(pFume, 3)} (${fmt(params.pFume, 1)}%)</td>
      <td class="num">${fmt(sFume, 3)} (${fmt(params.sFume, 1)}%)</td>
      <td class="num"></td>
    `
    );

    // BALANCE
    addFootRow(
      'row-balance',
      `
      <td class="sticky-col">BALANCE</td>
      <td class="num">${fmt(total.weight, 0)}</td>
      <td class="num">${fmt(balance.Cr, 1)}</td>
      <td class="num">${fmt(balance.Cr2O3, 1)}</td>
      <td class="num">${fmt(balance.Fe, 1)}</td>
      <td class="num">${fmt(balance.FeO, 1)}</td>
      <td class="num">${fmt(balance.Fe2O3, 1)}</td>
      <td class="num">${fmt(balance.MgO, 1)}</td>
      <td class="num">${fmt(balance.Si, 1)}</td>
      <td class="num">${fmt(balance.SiO2, 1)}</td>
      <td class="num">${fmt(balance.Al2O3, 1)}</td>
      <td class="num">${fmt(balance.CaO, 1)}</td>
      <td class="num">${fmt(balance.P, 3)}</td>
      <td class="num">${fmt(balance.S, 3)}</td>
      <td class="num">${fmt(balance.FC, 1)}</td>
    `
    );

    // TO SLAG
    addFootRow(
      'row-slag',
      `
      <td class="sticky-col">TO SLAG</td>
      <td class="num">${fmt(totalSlag, 0)}</td>
      <td class="num"></td>
      <td class="num">${fmt(slag.Cr2O3, 2)}</td>
      <td class="num"></td>
      <td class="num">${fmt(slag.FeO, 2)}</td>
      <td class="num">${fmt(slag.Fe2O3, 2)}</td>
      <td class="num">${fmt(slag.MgO, 2)}</td>
      <td class="num"></td>
      <td class="num">${fmt(slag.SiO2, 2)}</td>
      <td class="num">${fmt(slag.Al2O3, 2)}</td>
      <td class="num">${fmt(slag.CaO, 2)}</td>
      <td class="num">${fmt(slag.P, 3)}</td>
      <td class="num">${fmt(slag.S, 3)}</td>
      <td class="num"></td>
    `
    );

    // % of slag
    const slagPct = (v) => (totalSlag > 0 ? fmt((v / totalSlag) * 100, 1) : '0.0');
    const slagPct3 = (v) => (totalSlag > 0 ? fmt((v / totalSlag) * 100, 3) : '0.000');
    addFootRow(
      'row-slag-pct',
      `
      <td class="sticky-col">% of slag</td>
      <td class="num"></td>
      <td class="num"></td>
      <td class="num">${slagPct(slag.Cr2O3)}</td>
      <td class="num"></td>
      <td class="num">${slagPct(slag.FeO)}</td>
      <td class="num">${slagPct(slag.Fe2O3)}</td>
      <td class="num">${slagPct(slag.MgO)}</td>
      <td class="num"></td>
      <td class="num">${slagPct(slag.SiO2)}</td>
      <td class="num">${slagPct(slag.Al2O3)}</td>
      <td class="num">${slagPct(slag.CaO)}</td>
      <td class="num">${slagPct3(slag.P)}</td>
      <td class="num">${slagPct3(slag.S)}</td>
      <td class="num"></td>
    `
    );

    // TO ALLOY
    addFootRow(
      'row-alloy',
      `
      <td class="sticky-col">TO ALLOY</td>
      <td class="num">${fmt(totalAlloy, 0)}</td>
      <td class="num">${fmt(res.crAlloy, 2)}</td>
      <td class="num"></td>
      <td class="num">${fmt(res.feAlloy, 2)}</td>
      <td class="num"></td>
      <td class="num"></td>
      <td class="num"></td>
      <td class="num">${fmt(res.siAlloy, 2)}</td>
      <td class="num"></td>
      <td class="num"></td>
      <td class="num"></td>
      <td class="num">${fmt(res.pAlloy, 3)}</td>
      <td class="num">${fmt(res.sAlloy, 3)}</td>
      <td class="num">${fmt(res.cAlloy, 2)}</td>
    `
    );

    // % of alloy
    addFootRow(
      'row-alloy-pct',
      `
      <td class="sticky-col">% of alloy</td>
      <td class="num"></td>
      <td class="num">${fmt(alloyPct.Cr, 2)}</td>
      <td class="num"></td>
      <td class="num">${fmt(alloyPct.Fe, 2)}</td>
      <td class="num"></td>
      <td class="num"></td>
      <td class="num"></td>
      <td class="num">${fmt(alloyPct.Si, 2)}</td>
      <td class="num"></td>
      <td class="num"></td>
      <td class="num"></td>
      <td class="num">${fmt(alloyPct.P, 3)}</td>
      <td class="num">${fmt(alloyPct.S, 3)}</td>
      <td class="num">${fmt(alloyPct.C, 2)}</td>
    `
    );

    // Bottom Ratios Bar
    ratioBasicity.textContent = res.basicity !== null ? fmt(res.basicity, 3) : '—';
    ratioMgoAl2o3.textContent = res.mgoAl2o3 !== null ? fmt(res.mgoAl2o3, 3) : '—';
    ratioFcAlloy.textContent = res.fcPerTonAlloy !== null ? fmt(res.fcPerTonAlloy, 0) : '—';
    ratioSlagAlloy.textContent = res.slagAlloyRatio !== null ? fmt(res.slagAlloyRatio, 3) : '—';
    ratioFcOre.textContent = res.fcPerTonOre !== null ? fmt(res.fcPerTonOre, 0) : '—';
    ratioOreRate.textContent = res.oreRate !== null ? fmt(res.oreRate, 0) : '—';

    // Carbon Control Table
    const cc = res.carbonControl;
    carbonControlBody.innerHTML = `
      <tr><td>Cr2O3</td><td class="num">${fmt(cc.fcReqCr2O3, 3)}</td></tr>
      <tr><td>FeO</td><td class="num">${fmt(cc.fcReqFeO, 3)}</td></tr>
      <tr><td>SiO2</td><td class="num">${fmt(cc.fcReqSiO2, 3)}</td></tr>
      <tr><td>Alloy (Dissolved C)</td><td class="num">${fmt(cc.fcReqAlloy, 3)}</td></tr>
      <tr><td>Fe2O3</td><td class="num">${fmt(cc.fcReqFe2O3, 3)}</td></tr>
      <tr class="summary-row-bold"><td>Total FC Reqd</td><td class="num">${fmt(cc.fcReqTotal, 3)}</td></tr>
      <tr><td>FC (In)</td><td class="num">${fmt(cc.fcIn, 3)}</td></tr>
      <tr class="summary-row-highlight"><td>%FC Supplied</td><td class="num">${cc.fcInPct !== null ? fmt(cc.fcInPct, 1) + '%' : '—'}</td></tr>
    `;

    // Silicon Control Table
    const sc = res.siliconControl;
    siliconControlBody.innerHTML = `
      <tr><td>In Slag (${fmt(params.slagSiO2, 0)}% Target)</td><td class="num">${fmt(sc.sio2ReqSlag, 3)}</td></tr>
      <tr><td>In Alloy</td><td class="num">${fmt(sc.sio2ReqAlloy, 3)}</td></tr>
      <tr class="summary-row-bold"><td>Total SiO2 Reqd</td><td class="num">${fmt(sc.sio2ReqTotal, 3)}</td></tr>
      <tr><td>SiO2 (In)</td><td class="num">${fmt(sc.sio2In, 3)}</td></tr>
      <tr class="summary-row-highlight"><td>%SiO2 Supplied</td><td class="num">${sc.sio2InPct !== null ? fmt(sc.sio2InPct, 1) + '%' : '—'}</td></tr>
    `;

    // Reductant Mix Table
    const redTotalWt = subtotals.reductant.weight;
    const redMats = rows.filter((r) => r.mat.category === 'reductant');
    reductantMixBody.innerHTML =
      redMats
        .map(({ mat, d }) => {
          const share = redTotalWt > 0 ? (d.weight / redTotalWt) * 100 : 0;
          return `<tr><td>% OF ${mat.name}</td><td class="num">${fmt(share, 0)}%</td></tr>`;
        })
        .join('') +
      `<tr class="summary-row-bold"><td>Total Reductant</td><td class="num">${redTotalWt > 0 ? '100%' : '0%'}</td></tr>`;

    // P Contribution Table
    const pTotal = total.P;
    const pShare = (v) => (pTotal > 0 ? (v / pTotal) * 100 : 0);
    pContribBody.innerHTML = `
      <tr><td>ORE</td><td class="num">${fmt(pShare(subtotals.ore.P), 0)}%</td></tr>
      <tr><td>REDUCTANT</td><td class="num">${fmt(pShare(subtotals.reductant.P), 0)}%</td></tr>
      <tr><td>FLUX</td><td class="num">${fmt(pShare(subtotals.flux.P), 0)}%</td></tr>
      <tr class="summary-row-bold"><td>Total P</td><td class="num">${pTotal > 0 ? '100%' : '0%'} (${fmt(pTotal, 3)} kg)</td></tr>
    `;

    // Product Range vs Burden (%)
    const specs = [
      {
        name: 'CHROMIUM',
        range: '58% +/- 3',
        val: alloyPct.Cr,
        dec: 1,
        ok: totalAlloy > 0 && alloyPct.Cr >= 55 && alloyPct.Cr <= 61
      },
      {
        name: 'SILICON',
        range: '4% +/- 2.5',
        val: alloyPct.Si,
        dec: 1,
        ok: totalAlloy > 0 && alloyPct.Si >= 1.5 && alloyPct.Si <= 6.5
      },
      {
        name: 'CARBON',
        range: '7.5% +/- 1.5',
        val: alloyPct.C,
        dec: 1,
        ok: totalAlloy > 0 && alloyPct.C >= 6.0 && alloyPct.C <= 9.0
      },
      {
        name: 'PHOSPHORUS',
        range: '0.040% MAX',
        val: alloyPct.P,
        dec: 3,
        ok: totalAlloy > 0 && alloyPct.P <= 0.04
      },
      {
        name: 'SULPHUR',
        range: '0.050% MAX',
        val: alloyPct.S,
        dec: 3,
        ok: totalAlloy > 0 && alloyPct.S <= 0.05
      }
    ];

    productSpecBody.innerHTML = specs
      .map((s) => {
        const badge =
          totalAlloy <= 0
            ? '<span class="grade-tag">—</span>'
            : s.ok
            ? '<span class="status-badge status-ok">IN SPEC</span>'
            : '<span class="status-badge status-warn">CHECK</span>';
        return `
          <tr>
            <td class="mat-name">${s.name}</td>
            <td>${s.range}</td>
            <td class="num">${fmt(s.val, s.dec)}</td>
            <td>${badge}</td>
          </tr>
        `;
      })
      .join('');
  }

  function renderStoredDataTable() {
    const ores = materials.filter((m) => m.category === 'ore');
    const reductants = materials.filter((m) => m.category === 'reductant');
    const fluxes = materials.filter((m) => m.category === 'flux');
    const ordered = [...ores, null, ...reductants, ...fluxes];

    let h1 = '<th class="sticky-col" rowspan="2">ELEMENTS</th>';
    ordered.forEach((mat) => {
      if (!mat) {
        h1 += '<th class="sep-col" rowspan="2" aria-hidden="true"></th>';
      } else {
        const cls =
          mat.category === 'ore'
            ? 'col-ore'
            : mat.category === 'reductant'
            ? 'col-red'
            : 'col-flux';
        h1 += `<th class="num ${cls}">${mat.name}</th>`;
      }
    });

    let h2 = '';
    ordered.forEach((mat) => {
      if (!mat) return;
      const cls =
        mat.category === 'ore'
          ? 'col-ore'
          : mat.category === 'reductant'
          ? 'col-red'
          : 'col-flux';
      h2 += `<th class="num ${cls}">${mat.grade || ''}</th>`;
    });

    storedTableHead.innerHTML = `<tr>${h1}</tr><tr class="grade-subrow">${h2}</tr>`;
    storedTableBody.innerHTML = '';

    ELEMENTS.forEach((el) => {
      const tr = document.createElement('tr');
      const labelTd = document.createElement('td');
      labelTd.className = 'sticky-col mat-name';
      labelTd.textContent = el;
      tr.appendChild(labelTd);

      ordered.forEach((mat) => {
        if (!mat) {
          const sepTd = document.createElement('td');
          sepTd.className = 'sep-col';
          tr.appendChild(sepTd);
          return;
        }

        const td = document.createElement('td');
        td.className = 'num';
        const val = mat.composition[el] ?? 0;

        if (isEditingStored) {
          const inp = document.createElement('input');
          inp.type = 'number';
          inp.step = 'any';
          inp.min = '0';
          inp.className = 'stored-input';
          inp.value = val;
          inp.setAttribute('aria-label', `${mat.name} ${el} percentage`);
          inp.addEventListener('input', () => {
            const parsed = parseFloat(inp.value);
            mat.composition[el] = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
            saveMaterials();
            renderInputTables();
            renderCalculations();
            updateStoredCalculatedRows();
          });
          td.appendChild(inp);
        } else {
          td.textContent = fmtCompact(val);
        }

        tr.appendChild(td);
      });

      storedTableBody.appendChild(tr);
    });

    // Calculated section header + 5 rows (Cr, Fe, Si, Cr/Fe, MgO/Al2O3) matching top of CCP-1 sheet
    const divTr = document.createElement('tr');
    divTr.className = 'stored-divider-row';
    divTr.innerHTML = `<td class="sticky-col">Calculated</td><td colspan="${ordered.length}">Elemental Assay &amp; Key Ratios (Per 100 kg Material / Ash Oxide Basis)</td>`;
    storedTableBody.appendChild(divTr);

    const calcRows = [
      { key: 'Cr', label: 'Cr', fn: (c) => c.Cr2O3 * F_CR_IN_CR2O3 },
      { key: 'Fe', label: 'Fe', fn: (c) => c.FeO * F_FE_IN_FEO + c.Fe2O3 * F_FE_IN_FE2O3 },
      { key: 'Si', label: 'Si', fn: (c) => c.SiO2 * F_SI_IN_SIO2 },
      {
        key: 'CrFe',
        label: 'Cr / Fe',
        fn: (c) => {
          const cr = c.Cr2O3 * F_CR_IN_CR2O3;
          const fe = c.FeO * F_FE_IN_FEO + c.Fe2O3 * F_FE_IN_FE2O3;
          return fe > 0 ? cr / fe : 0;
        }
      },
      {
        key: 'MgOAl2O3',
        label: 'MgO / Al2O3',
        fn: (c) => (c.Al2O3 > 0 ? c.MgO / c.Al2O3 : null)
      }
    ];

    calcRows.forEach((rowDef) => {
      const tr = document.createElement('tr');
      tr.className = 'stored-calc-row';
      tr.dataset.calcKey = rowDef.key;

      const lbl = document.createElement('td');
      lbl.className = 'sticky-col mat-name';
      lbl.textContent = rowDef.label;
      tr.appendChild(lbl);

      ordered.forEach((mat) => {
        if (!mat) {
          const sepTd = document.createElement('td');
          sepTd.className = 'sep-col';
          tr.appendChild(sepTd);
          return;
        }
        const td = document.createElement('td');
        td.className = 'num';
        td.dataset.matId = mat.id;
        const v = rowDef.fn(mat.composition);
        td.textContent = v === null ? '—' : fmt(v, 2);
        tr.appendChild(td);
      });

      storedTableBody.appendChild(tr);
    });
  }

  function updateStoredCalculatedRows() {
    const mapById = Object.fromEntries(materials.map((m) => [m.id, m.composition]));
    const calcRows = {
      Cr: (c) => c.Cr2O3 * F_CR_IN_CR2O3,
      Fe: (c) => c.FeO * F_FE_IN_FEO + c.Fe2O3 * F_FE_IN_FE2O3,
      Si: (c) => c.SiO2 * F_SI_IN_SIO2,
      CrFe: (c) => {
        const cr = c.Cr2O3 * F_CR_IN_CR2O3;
        const fe = c.FeO * F_FE_IN_FEO + c.Fe2O3 * F_FE_IN_FE2O3;
        return fe > 0 ? cr / fe : 0;
      },
      MgOAl2O3: (c) => (c.Al2O3 > 0 ? c.MgO / c.Al2O3 : null)
    };

    storedTableBody.querySelectorAll('tr.stored-calc-row').forEach((tr) => {
      const fn = calcRows[tr.dataset.calcKey];
      if (!fn) return;
      tr.querySelectorAll('td[data-mat-id]').forEach((td) => {
        const c = mapById[td.dataset.matId];
        if (!c) return;
        const v = fn(c);
        td.textContent = v === null ? '—' : fmt(v, 2);
      });
    });
  }

  function switchTab(targetTab) {
    tabBtns.forEach((btn) => {
      const active = btn.dataset.tab === targetTab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    Object.entries(panels).forEach(([key, panel]) => {
      const active = key === targetTab;
      panel.hidden = !active;
      panel.classList.toggle('active', active);
    });
  }

  function exportCsv() {
    const res = computeFullSheet();
    const { rows, subtotals, total, pFume, sFume, balance, slag, totalSlag, totalAlloy, alloyPct } = res;
    const header = [
      'R.M', 'QTY/KG', 'Cr', 'Cr2O3', 'Fe', 'FeO', 'Fe2O3',
      'MgO', 'Si', 'SiO2', 'Al2O3', 'CaO', 'P', 'S', 'FC'
    ];
    const lines = [header.join(',')];

    rows.forEach(({ mat, d }) => {
      if (d.weight <= 0) return;
      lines.push([
        `"${mat.name}"`, d.weight.toFixed(0), d.Cr.toFixed(2), d.Cr2O3.toFixed(2),
        d.Fe.toFixed(2), d.FeO.toFixed(2), d.Fe2O3.toFixed(2), d.MgO.toFixed(2),
        d.Si.toFixed(2), d.SiO2.toFixed(2), d.Al2O3.toFixed(2), d.CaO.toFixed(2),
        d.P.toFixed(4), d.S.toFixed(4), d.FC.toFixed(2)
      ].join(','));
    });

    lines.push([
      `"TOTAL (Ore ${subtotals.ore.weight.toFixed(0)} kg)"`, total.weight.toFixed(0),
      total.Cr.toFixed(2), total.Cr2O3.toFixed(2), total.Fe.toFixed(2), total.FeO.toFixed(2),
      total.Fe2O3.toFixed(2), total.MgO.toFixed(2), total.Si.toFixed(2), total.SiO2.toFixed(2),
      total.Al2O3.toFixed(2), total.CaO.toFixed(2), total.P.toFixed(4), total.S.toFixed(4),
      total.FC.toFixed(2)
    ].join(','));

    lines.push([
      '"Fume Loss"', '', '', '', '', '', '', '', '', '', '', '',
      pFume.toFixed(4), sFume.toFixed(4), ''
    ].join(','));

    lines.push([
      '"BALANCE"', total.weight.toFixed(0),
      balance.Cr.toFixed(2), balance.Cr2O3.toFixed(2), balance.Fe.toFixed(2), balance.FeO.toFixed(2),
      balance.Fe2O3.toFixed(2), balance.MgO.toFixed(2), balance.Si.toFixed(2), balance.SiO2.toFixed(2),
      balance.Al2O3.toFixed(2), balance.CaO.toFixed(2), balance.P.toFixed(4), balance.S.toFixed(4),
      balance.FC.toFixed(2)
    ].join(','));

    lines.push([
      '"TO SLAG"', totalSlag.toFixed(1), '', slag.Cr2O3.toFixed(2), '', slag.FeO.toFixed(2),
      slag.Fe2O3.toFixed(2), slag.MgO.toFixed(2), '', slag.SiO2.toFixed(2),
      slag.Al2O3.toFixed(2), slag.CaO.toFixed(2), slag.P.toFixed(4), slag.S.toFixed(4), ''
    ].join(','));

    lines.push([
      '"TO ALLOY"', totalAlloy.toFixed(1), res.crAlloy.toFixed(2), '', res.feAlloy.toFixed(2),
      '', '', '', res.siAlloy.toFixed(2), '', '', '', res.pAlloy.toFixed(4),
      res.sAlloy.toFixed(4), res.cAlloy.toFixed(2)
    ].join(','));

    lines.push([
      '"% of alloy"', '', alloyPct.Cr.toFixed(2), '', alloyPct.Fe.toFixed(2),
      '', '', '', alloyPct.Si.toFixed(2), '', '', '', alloyPct.P.toFixed(3),
      alloyPct.S.toFixed(3), alloyPct.C.toFixed(2)
    ].join(','));

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ccp1_burden_calculation.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // Event Listeners
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  ashBasisToggle.addEventListener('change', renderCalculations);

  Object.entries(paramInputs).forEach(([key, inp]) => {
    inp.addEventListener('input', () => {
      const val = parseFloat(inp.value);
      params[key] = Number.isFinite(val) && val >= 0 ? val : 0;
      saveParams();
      renderCalculations();
    });
  });

  btnLoadSample.addEventListener('click', () => {
    Object.keys(AF30_WEIGHTS).forEach((id) => {
      weights[id] = AF30_WEIGHTS[id];
    });
    saveWeights();
    renderInputTables();
    renderCalculations();
  });

  btnClearInputs.addEventListener('click', () => {
    Object.keys(weights).forEach((id) => {
      weights[id] = 0;
    });
    saveWeights();
    renderInputTables();
    renderCalculations();
  });

  btnPrint.addEventListener('click', () => window.print());
  btnExportCsv.addEventListener('click', exportCsv);

  btnToggleEdit.addEventListener('click', () => {
    isEditingStored = !isEditingStored;
    btnToggleEdit.textContent = isEditingStored ? 'Lock Editing' : 'Enable Editing';
    btnToggleEdit.classList.toggle('editing-active', isEditingStored);
    storedModeNote.textContent = isEditingStored
      ? 'Editing mode active. Changes automatically save and recalculate the Burden Sheet.'
      : 'Read-only mode. Values match your saved sheet. Click "Enable Editing" to edit values, or "Load AF-30 R2 Assays" to apply printed sheet assays (incl. Gas Cutting FeO 84.04%).';
    renderStoredDataTable();
  });

  btnLoadAf30Assays.addEventListener('click', () => {
    materials = cloneDefaultMaterials();
    materials.forEach((m) => {
      const over = AF30_ASSAY_OVERRIDES[m.id];
      if (over) {
        Object.assign(m.composition, over);
      }
    });
    saveMaterials();
    renderStoredDataTable();
    renderInputTables();
    renderCalculations();
  });

  btnResetStored.addEventListener('click', () => {
    materials = cloneDefaultMaterials();
    saveMaterials();
    renderStoredDataTable();
    renderInputTables();
    renderCalculations();
  });

  // Init
  if (metaDateInput && !metaDateInput.value) {
    metaDateInput.valueAsDate = new Date();
  }
  syncParamInputs();
  renderInputTables();
  renderCalculations();
  renderStoredDataTable();
})();
