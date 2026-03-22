'use strict';
const LA = [-118.2437, 34.0522];
let map, routeData, schoolData, equityData, scatterChart;

function tierColor(tier) {
  return { severe:'#e84141', high:'#ff7b00', moderate:'#ffd700', low:'#44cc44' }[tier] || '#8891a4';
}

map = new maplibregl.Map({
  container:'map',
  style:{version:8,sources:{base:{type:'raster',tiles:['https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png'],tileSize:256,attribution:'© CARTO © OSM'}},layers:[{id:'base',type:'raster',source:'base'}]},
  center:LA, zoom:10
});
map.addControl(new maplibregl.NavigationControl({showCompass:false}),'bottom-right');

map.on('load', () => {
  Promise.all([
    fetch('data/bus_routes_iei.geojson').then(r=>r.json()),
    fetch('data/schools.geojson').then(r=>r.json()),
    fetch('data/equity_stats.json').then(r=>r.json()),
  ]).then(([routes, schools, equity]) => {
    routeData = routes;
    schoolData = schools;
    equityData = equity;

    // Stats
    const worst = routes.features.reduce((b,f)=>f.properties.iei_score>b.properties.iei_score?f:b);
    document.getElementById('stat-worst').textContent = worst.properties.school_name.split(' ').slice(0,2).join(' ');
    const highIEI = routes.features.filter(f=>f.properties.iei_score>=65);
    const avgPM = highIEI.reduce((s,f)=>s+f.properties.pm25_avg,0)/highIEI.length;
    document.getElementById('stat-pm25').textContent = avgPM.toFixed(1)+' µg/m³';

    map.addSource('routes', {type:'geojson', data:routes});
    map.addSource('schools', {type:'geojson', data:schools});

    // Route glows
    map.addLayer({
      id:'route-glow', type:'line', source:'routes',
      paint:{
        'line-color':['match',['get','exposure_tier'],'severe','#e84141','high','#ff7b00','moderate','#ffd700','#44cc44'],
        'line-width':10, 'line-opacity':0.18, 'line-blur':4
      }
    });
    map.addLayer({
      id:'route-lines', type:'line', source:'routes',
      paint:{
        'line-color':['match',['get','exposure_tier'],'severe','#e84141','high','#ff7b00','moderate','#ffd700','#44cc44'],
        'line-width':3, 'line-opacity':0.9
      }
    });
    map.addLayer({
      id:'route-labels', type:'symbol', source:'routes',
      minzoom:12,
      layout:{
        'text-field':['get','route_id'],
        'text-size':9,'symbol-placement':'line','text-offset':[0,-1]
      },
      paint:{'text-color':'rgba(255,255,255,0.7)','text-halo-color':'rgba(0,0,0,0.4)','text-halo-width':1},
      visibility:'none'
    });
    map.addLayer({
      id:'school-points', type:'circle', source:'schools',
      paint:{'circle-radius':5,'circle-color':'#3b9ddd','circle-opacity':0.9,'circle-stroke-width':1.5,'circle-stroke-color':'#fff'}
    });

    map.on('mouseenter','route-lines',()=>map.getCanvas().style.cursor='pointer');
    map.on('mouseleave','route-lines',()=>map.getCanvas().style.cursor='');
    map.on('click','route-lines', e => showRouteDetail(e.features[0].properties));
    map.on('mouseenter','school-points',()=>map.getCanvas().style.cursor='pointer');
    map.on('mouseleave','school-points',()=>map.getCanvas().style.cursor='');

    buildScatterChart(equity);
    setupFilters();
    document.getElementById('rd-close').addEventListener('click',()=>{
      document.getElementById('route-detail').style.display='none';
      document.getElementById('about-panel').style.display='';
    });
  });
});

function showRouteDetail(p) {
  document.getElementById('route-detail').style.display='';
  document.getElementById('about-panel').style.display='none';
  document.getElementById('rd-title').textContent = p.school_name;
  const color = tierColor(p.exposure_tier);
  document.getElementById('rd-content').innerHTML = `
    <div class="iei-display">
      <div class="score" style="color:${color}">${p.iei_score}</div>
      <div class="label">Inhalation Exposure Index</div>
      <div style="margin-top:6px"><span class="tier-badge tier-${p.exposure_tier}">${p.exposure_tier.toUpperCase()}</span></div>
    </div>
    <div class="info-row"><span class="info-key">Route ID</span><span class="info-value">${p.route_id}</span></div>
    <div class="info-row"><span class="info-key">Avg PM2.5</span><span class="info-value" style="color:${color}">${p.pm25_avg} µg/m³</span></div>
    <div class="info-row"><span class="info-key">Avg NO2</span><span class="info-value">${p.no2_avg} ppb</span></div>
    <div class="info-row"><span class="info-key">Route length</span><span class="info-value">${p.route_length_km} km</span></div>
    <div class="info-row"><span class="info-key">% low income students</span><span class="info-value">${p.pct_low_income}%</span></div>
    <div class="info-row"><span class="info-key">% minority students</span><span class="info-value">${p.pct_minority}%</span></div>
    <div class="info-row"><span class="info-key">Worst segment</span><span class="info-value">${p.worst_segment}</span></div>
    <div style="margin-top:10px;padding:8px;background:rgba(39,174,96,.08);border:1px solid rgba(39,174,96,.2);border-radius:6px;font-size:12px;color:var(--muted)">
      <strong style="color:#77dd77">Electrification priority:</strong> ${
        p.iei_score>=80 ? 'CRITICAL — replace diesel bus immediately' :
        p.iei_score>=65 ? 'HIGH — prioritize in next procurement cycle' :
        'MODERATE — include in long-term electrification plan'
      }
    </div>
  `;
}

function buildScatterChart(equity) {
  const ctx = document.getElementById('scatter-chart').getContext('2d');
  const data = equity.scatter_data;
  const colors = data.map(d => {
    const t = d.iei_score>=80?'severe':d.iei_score>=65?'high':d.iei_score>=45?'moderate':'low';
    return tierColor(t);
  });

  scatterChart = new Chart(ctx, {
    type:'scatter',
    data:{
      datasets:[{
        data: data.map(d=>({x:d.pct_low_income,y:d.iei_score})),
        pointBackgroundColor: colors,
        pointRadius: 5, pointHoverRadius: 7,
        label:'Bus routes'
      }]
    },
    options:{
      responsive:false,
      plugins:{legend:{display:false},tooltip:{callbacks:{
        label: ctx => {
          const d = data[ctx.dataIndex];
          return [`${d.school}`,`Poverty: ${d.pct_low_income}% | IEI: ${d.iei_score}`];
        }
      }}},
      scales:{
        x:{title:{display:true,text:'% Low Income Students',color:'#8891a4',font:{size:10}},grid:{color:'#252933'},ticks:{color:'#8891a4',font:{size:10}}},
        y:{title:{display:true,text:'IEI Score',color:'#8891a4',font:{size:10}},grid:{color:'#252933'},ticks:{color:'#8891a4',font:{size:10}},min:20,max:100}
      }
    }
  });
}

function setupFilters() {
  document.getElementById('filter-tier').addEventListener('change', e => {
    const val = e.target.value;
    const filter = val!=='all' ? ['==',['get','exposure_tier'],val] : null;
    ['route-lines','route-glow'].forEach(l=>map.setFilter(l,filter));
  });
  document.getElementById('show-schools').addEventListener('change', e => {
    map.setLayoutProperty('school-points','visibility',e.target.checked?'visible':'none');
  });
  document.getElementById('show-labels').addEventListener('change', e => {
    map.setLayoutProperty('route-labels','visibility',e.target.checked?'visible':'none');
  });
}
