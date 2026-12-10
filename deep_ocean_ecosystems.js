/* =====================================================================
   MB5370 Module 5 - Assignment: Mapping the world's deep ocean ecosystems
   Author:  Akhila Neesha Suresh Kumar
   Purpose: Map four deep ocean ecosystem types from ETOPO1 bathymetry,
            add a vector layer of hydrothermal vent fields, and show the
            result as a standalone app with a title and a legend.
   ===================================================================== */

// ---------------------------------------------------------------------
// 1. DATA
// ---------------------------------------------------------------------
// ETOPO1 global relief model (1 arc-minute). The 'bedrock' band is elevation
// in metres, so values below sea level are negative.
var etopo = ee.Image('NOAA/NGDC/ETOPO1');
var bathy = etopo.select('bedrock');
print('ETOPO1 image', etopo);

// My own vector data: InterRidge hydrothermal vent fields (CSV that I uploaded
// to my Earth Engine assets). CHANGE this asset ID to the one in your Assets tab.
var vents = ee.FeatureCollection('projects/earth-engine-1-514214/assets/interridge_vents');
print('Number of vent fields:', vents.size());
print('First vent field:', vents.first());

// ---------------------------------------------------------------------
// 2. ECOSYSTEM MAPS (binary images, 1 = ecosystem, land and "not" masked out)
// ---------------------------------------------------------------------
// Hadal trenches and troughs: deeper than 6000 m
var hadal = bathy.lt(-6000).selfMask();

// Abyssal plains: 3000 to 6000 m deep
var abyssal = bathy.gte(-6000).and(bathy.lt(-3000)).selfMask();

// Continental and island slopes: 250 to 3000 m deep
var slopes = bathy.gte(-3000).and(bathy.lt(-250)).selfMask();

// Submarine canyons: deeper than 200 m AND seafloor slope of more than 6 degrees
var steepness = ee.Terrain.slope(bathy);
var canyons = bathy.lt(-200).and(steepness.gt(6)).selfMask();

// ---------------------------------------------------------------------
// 3. COLOUR SCHEME (categorical: one clearly different colour per ecosystem)
// ---------------------------------------------------------------------
var colours = {
  slopes:  '#ffd166',  // yellow
  abyssal: '#06d6a0',  // green
  hadal:   '#ef476f',  // pink-red
  canyons: '#ffffff',  // white
  vents:   '#00e5ff'   // cyan
};

// ---------------------------------------------------------------------
// 4. MAP
// ---------------------------------------------------------------------
Map.setOptions('SATELLITE');
Map.setCenter(150, 0, 3);

// Add the layers from shallowest to deepest, so the small features stay on top
Map.addLayer(slopes,  {palette: [colours.slopes]},  'Continental and island slopes (250-3000 m)', true, 0.85);
Map.addLayer(abyssal, {palette: [colours.abyssal]}, 'Abyssal plains (3000-6000 m)', true, 0.85);
Map.addLayer(hadal,   {palette: [colours.hadal]},   'Hadal trenches and troughs (>6000 m)', true, 0.9);
Map.addLayer(canyons, {palette: [colours.canyons]}, 'Submarine canyons (>200 m, slope >6 degrees)', true, 0.9);
Map.addLayer(
  vents.style({color: '00e5ff', pointSize: 4, pointShape: 'circle', fillColor: '00e5ff'}),
  {}, 'Hydrothermal vent fields (InterRidge)');

// ---------------------------------------------------------------------
// 5. APP INTERFACE: title and legend
// ---------------------------------------------------------------------
var title = ui.Panel({style: {position: 'top-left', padding: '8px 12px', width: '300px'}});
title.add(ui.Label('Deep ocean ecosystems of the world', {fontWeight: 'bold', fontSize: '18px', margin: '0 0 4px 0'}));
title.add(ui.Label(
  'Ecosystems are mapped from ETOPO1 bathymetry (NOAA). Dots show active and inactive hydrothermal vent fields from the InterRidge Vents Database.',
  {fontSize: '12px', margin: '0'}));
Map.add(title);

var legend = ui.Panel({style: {position: 'bottom-left', padding: '8px 12px'}});
legend.add(ui.Label('Legend', {fontWeight: 'bold', fontSize: '14px', margin: '0 0 6px 0'}));

var addLegendRow = function(colour, name) {
  var box = ui.Label('', {backgroundColor: colour, padding: '8px', margin: '0 8px 4px 0', border: '1px solid #999999'});
  var text = ui.Label(name, {margin: '0 0 4px 0', fontSize: '12px'});
  legend.add(ui.Panel([box, text], ui.Panel.Layout.Flow('horizontal')));
};

addLegendRow(colours.slopes,  'Continental and island slopes (250-3000 m)');
addLegendRow(colours.abyssal, 'Abyssal plains (3000-6000 m)');
addLegendRow(colours.hadal,   'Hadal trenches and troughs (>6000 m)');
addLegendRow(colours.canyons, 'Submarine canyons (>200 m, slope >6 degrees)');
addLegendRow(colours.vents,   'Hydrothermal vent fields');
Map.add(legend);
