import { useEffect, useState } from 'react';

function GraphiqueSVG({ titre, sousTitre, mesures, courbes, minY, maxY, graduationsY, unite, seuil }) {
  const width = 560;
  const height = 175;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 26;

  const getX = (i) => padL + (i / Math.max(mesures.length - 1, 1)) * (width - padL - padR);
  const getY = (val) => height - padB - ((val - minY) / (maxY - minY)) * (height - padT - padB);

  return (
    <div style={panelStyle}>
      {/* En-tête du graphique + légende intégrée */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#F8FAFC' }}>{titre}</h2>
          <span style={{ fontSize: '11px', color: '#94A3B8' }}>{sousTitre}</span>
        </div>
        <div style={{ display: 'flex', gap: '12px', fontSize: '11px' }}>
          {courbes.map((c) => (
            <span key={c.cle} style={{ color: c.couleur, fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: c.couleur, display: 'inline-block' }} />
              {c.nom}
            </span>
          ))}
        </div>
      </div>

      {/* Zone SVG */}
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', flex: 1, background: '#0B1120', borderRadius: '8px', border: '1px solid #1E293B' }}>
        {/* Grille horizontale */}
        {graduationsY.map((val) => {
          const y = getY(val);
          const isZero = val === 0;
          return (
            <g key={val}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke={isZero ? '#475569' : '#1E293B'}
                strokeWidth={isZero ? '1.5' : '1'}
              />
              <text x="6" y={y + 4} fontSize="10" fill="#64748B" fontFamily="monospace">
                {val}{unite}
              </text>
            </g>
          );
        })}

        {/* Ligne de seuil BMS */}
        {seuil && (
          <g>
            <line
              x1={padL}
              y1={getY(seuil.valeur)}
              x2={width - padR}
              y2={getY(seuil.valeur)}
              stroke="#F43F5E"
              strokeWidth="1.2"
              strokeDasharray="4,4"
            />
            <text x={width - padR - 4} y={getY(seuil.valeur) - 4} fontSize="9.5" fill="#F43F5E" textAnchor="end" fontWeight="600">
              {seuil.label}
            </text>
          </g>
        )}

        {/* Courbes */}
        {courbes.map((c) => {
          const points = mesures.map((m, i) => `${getX(i)},${getY(m[c.cle])}`).join(' ');
          return <polyline key={c.cle} fill="none" stroke={c.couleur} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" points={points} />;
        })}

        {/* Points et axe temporel */}
        {mesures.map((m, i) => {
          const x = getX(i);
          return (
            <g key={i}>
              {m.CmdLoad === 0 && (
                <rect x={x - 7} y={padT} width="14" height={height - padT - padB} fill="rgba(244, 63, 94, 0.14)" />
              )}
              {courbes.map((c) => (
                <circle key={c.cle} cx={x} cy={getY(m[c.cle])} r="3.5" fill={c.couleur} stroke="#0B1120" strokeWidth="1.2">
                  <title>{`${c.nom} (${m.timestamp.slice(11, 16)}) : ${m[c.cle]} ${unite}`}</title>
                </circle>
              ))}
              <text x={x} y={height - 8} fontSize="10" textAnchor="middle" fill="#64748B" fontFamily="monospace">
                {m.timestamp.slice(11, 16)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function App() {
  const [mesures, setMesures] = useState([]);

  useEffect(() => {
    // Suppression des marges blanches par défaut du navigateur
    document.body.style.margin = '0';
    document.body.style.backgroundColor = '#0B1120';

    fetch('/data.json')
      .then((res) => res.json())
      .then((json) => {
        const enrichi = json.map((m) => ({
          ...m,
          pPanneau: +(m.Up * m.Ipmes).toFixed(2),
          pBatterie: +(m.Ub * m.Ibmes).toFixed(2),
        }));
        setMesures(enrichi);
      });
  }, []);

  if (mesures.length === 0) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0B1120', color: '#38BDF8', fontFamily: 'sans-serif' }}>
        Initialisation de la télémétrie solaire...
      </div>
    );
  }

  const derniere = mesures[mesures.length - 1];
  const rendement =
    derniere.pPanneau > 0.5 && derniere.pBatterie > 0
      ? Math.min(100, Math.round((derniere.pBatterie / derniere.pPanneau) * 100))
      : null;

  return (
    <div
      style={{
        height: '100vh',
        width: '100vw',
        boxSizing: 'border-box',
        background: 'radial-gradient(circle at top right, #172554 0%, #0B1120 55%)',
        color: '#F8FAFC',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '14px 24px',
        overflow: 'hidden',
      }}
    >
 

      {/* LIGNE DES 4 INDICATEURS CLÉS (KPI) */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px', margin: '10px 0' }}>
        <div style={{ ...kpiCard, borderLeft: '4px solid #FBBF24' }}>
          <div style={kpiTitle}>PRODUCTION SOLAIRE</div>
          <div style={{ ...kpiValue, color: '#FBBF24' }}>{derniere.pPanneau} <span style={{ fontSize: '14px' }}>W</span></div>
          <div style={kpiSub}>Up : {derniere.Up} V &nbsp;•&nbsp; Ipmes : {derniere.Ipmes} A</div>
        </div>

        <div style={{ ...kpiCard, borderLeft: '4px solid #10B981' }}>
          <div style={kpiTitle}>BATTERIE & FLUX</div>
          <div style={{ ...kpiValue, color: '#10B981' }}>{derniere.Ub} <span style={{ fontSize: '14px' }}>V</span></div>
          <div style={kpiSub}>
            {derniere.Ibmes >= 0 ? `Charge : +${derniere.Ibmes} A` : `Décharge : ${derniere.Ibmes} A`} ({derniere.pBatterie} W)
          </div>
        </div>

        <div style={{ ...kpiCard, borderLeft: '4px solid #38BDF8' }}>
          <div style={kpiTitle}>THERMIQUE & RENDEMENT</div>
          <div style={{ ...kpiValue, color: '#38BDF8' }}>{derniere.Tbatt} <span style={{ fontSize: '14px' }}>°C</span></div>
          <div style={kpiSub}>Rendement MPPT : {rendement !== null ? `${rendement} %` : 'Veille'}</div>
        </div>

        <div style={{ ...kpiCard, borderLeft: `4px solid ${derniere.CmdLoad === 1 ? '#10B981' : '#F43F5E'}` }}>
          <div style={kpiTitle}>PROTECTION BMS (CMDLOAD)</div>
          <div style={{ ...kpiValue, color: derniere.CmdLoad === 1 ? '#10B981' : '#F43F5E', fontSize: '18px', padding: '3px 0' }}>
            {derniere.CmdLoad === 1 ? 'CHARGE ACTIVE (1)' : 'CHARGE COUPÉE (0)'}
          </div>
          <div style={kpiSub}>{derniere.CmdLoad === 1 ? 'Tension nominale' : 'Sécurité sous-tension'}</div>
        </div>
      </section>

      {/* GRILLE 2x2 DES 4 GRAPHIQUES */}
      <main style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: '14px', flex: 1, minHeight: 0 }}>
        <GraphiqueSVG
          titre="1. Puissances & Conversion MPPT"
          sousTitre="Comparaison puissance panneau vs batterie (W)"
          mesures={mesures}
          minY={-5}
          maxY={12}
          graduationsY={[-5, 0, 5, 10]}
          unite="W"
          courbes={[
            { cle: 'pPanneau', nom: 'Panneau', couleur: '#FBBF24' },
            { cle: 'pBatterie', nom: 'Batterie', couleur: '#38BDF8' },
          ]}
        />

        <GraphiqueSVG
          titre="2. Tensions & Seuil de Sécurité"
          sousTitre="Suivi Up / Ub et seuil de coupure BMS (V)"
          mesures={mesures}
          minY={0}
          maxY={20}
          graduationsY={[0, 5, 10, 15, 20]}
          unite="V"
          seuil={{ valeur: 11.8, label: 'Seuil BMS 11.8V' }}
          courbes={[
            { cle: 'Up', nom: 'Up (Panneau)', couleur: '#FBBF24' },
            { cle: 'Ub', nom: 'Ub (Batterie)', couleur: '#10B981' },
          ]}
        />

        <GraphiqueSVG
          titre="3. Bilan Courant (Charge / Décharge)"
          sousTitre="Flux positif = charge solaire | négatif = consommation (A)"
          mesures={mesures}
          minY={-0.5}
          maxY={1.0}
          graduationsY={[-0.5, 0, 0.5, 1.0]}
          unite="A"
          courbes={[
            { cle: 'Ibmes', nom: 'Ibmes (Batterie)', couleur: '#38BDF8' },
            { cle: 'Ipmes', nom: 'Ipmes (Panneau)', couleur: '#F59E0B' },
          ]}
        />

        <GraphiqueSVG
          titre="4. Surveillance Thermique Batterie"
          sousTitre="Température cellule Tbatt et seuil d'alerte (°C)"
          mesures={mesures}
          minY={0}
          maxY={50}
          graduationsY={[0, 15, 30, 45]}
          unite="°C"
          seuil={{ valeur: 45, label: 'Alerte 45°C' }}
          courbes={[
            { cle: 'Tbatt', nom: 'Tbatt', couleur: '#A78BFA' },
          ]}
        />
      </main>
    </div>
  );
}

const kpiCard = {
  background: '#111827',
  borderTop: '1px solid #1E293B',
  borderRight: '1px solid #1E293B',
  borderBottom: '1px solid #1E293B',
  borderRadius: '8px',
  padding: '10px 14px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
};

const kpiTitle = {
  fontSize: '10.5px',
  fontWeight: '700',
  letterSpacing: '0.8px',
  color: '#94A3B8',
};

const kpiValue = {
  fontSize: '22px',
  fontWeight: '700',
  margin: '2px 0',
};

const kpiSub = {
  fontSize: '11.5px',
  color: '#CBD5E1',
};

const panelStyle = {
  background: '#111827',
  border: '1px solid #1E293B',
  borderRadius: '10px',
  padding: '10px 14px',
  display: 'flex',
  flexDirection: 'column',
  minHeight: 0,
};

export default App;