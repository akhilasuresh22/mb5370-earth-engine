/* =====================================================================
   MB5370 Module 4 - Workshop 4: Allen Coral Atlas analysis
   Author:  Akhila
   Purpose: Find which research station has the most coral/algae within
            snorkelling distance (800 m) of the station, using the
            Allen Coral Atlas benthic map.
   ===================================================================== */

// ---------------------------------------------------------------------
// 1. GLOBAL VARIABLES
// ---------------------------------------------------------------------
var distance = 800; // metres allowed to snorkel from the station

// Allen Coral Atlas v2.0 (5 m pixels; bands: geomorphic, benthic, reef_mask)
var aca = ee.Image('ACA/reef_habitat/v2_0');

// ---------------------------------------------------------------------
// 2. RESEARCH STATION LOCATIONS  (ee.Geometry.Point takes [longitude, latitude])
// ---------------------------------------------------------------------
// Stations 1 to 5: coordinates from Table 4 of the workbook
var HeronIsland = ee.Feature(ee.Geometry.Point([151.91400746, -23.44100605]), {Station: 'Heron Island'});
var HamiltonIsland = ee.Feature(ee.Geometry.Point([148.95757924, -20.34639327]), {Station: 'Hamilton Island'});
var LizardIsland = ee.Feature(ee.Geometry.Point([145.44647541, -14.66767257]), {Station: 'Lizard Island'});
var DaydreamIsland = ee.Feature(ee.Geometry.Point([148.81555647, -20.25161732]), {Station: 'Daydream Island'});
var OrpheusIsland = ee.Feature(ee.Geometry.Point([146.49992691, -18.63411616]), {Station: 'Orpheus Island'});

// Stations 6 to 10: my own choices (approximate coordinates, checked on the map)
var OneTreeIsland = ee.Feature(ee.Geometry.Point([152.0914, -23.5081]), {Station: 'One Tree Island'});
var MooreaGump = ee.Feature(ee.Geometry.Point([-149.8265, -17.4898]), {Station: 'Moorea Gump Station'});
var CoconutIsland = ee.Feature(ee.Geometry.Point([-157.7917, 21.4333]), {Station: 'Coconut Island HIMB'});
var CarrieBowCay = ee.Feature(ee.Geometry.Point([-88.0814, 16.8028]), {Station: 'Carrie Bow Cay'});
var EilatIUI = ee.Feature(ee.Geometry.Point([34.9167, 29.5017]), {Station: 'Eilat IUI'});

// ---------------------------------------------------------------------
// 3. VECTOR OPERATIONS
// ---------------------------------------------------------------------
var field_stations = ee.FeatureCollection([
  HeronIsland, HamiltonIsland, LizardIsland, DaydreamIsland, OrpheusIsland,
  OneTreeIsland, MooreaGump, CoconutIsland, CarrieBowCay, EilatIUI
]);
print('Field stations', field_stations);

Map.setOptions('SATELLITE');
Map.addLayer(field_stations, {color: 'red'}, 'Research stations');

// Test a buffer on one feature only (buffer works on a single feature)
var bufferTest = ee.Feature(field_stations.first()).buffer(distance);
Map.addLayer(bufferTest, {color: 'yellow'}, 'Test buffer (first station)');

// A function that buffers one feature; .map() applies it to every station
var bufferer = function(feature) {
  var buffered = feature.buffer(distance);
  return buffered;
};
var bufferedStations = field_stations.map(bufferer);
print('Buffered stations', bufferedStations);
Map.addLayer(bufferedStations, {color: 'yellow'}, 'Buffered stations (800 m)');

// ---------------------------------------------------------------------
// 4. ACA OPERATIONS
// ---------------------------------------------------------------------
print('Allen Coral Atlas', aca);

// Select the benthic band (not the geomorphic band)
var benthic = aca.select('benthic');
Map.addLayer(benthic.selfMask(), {min: 11, max: 18}, 'ACA benthic (quick look)', false);

// Binary image: 1 = coral/algae (class 15), 0 = everything else
var coral = benthic.eq(15);
// Mask all 0 values so only coral/algae pixels are left
coral = coral.selfMask();
Map.addLayer(coral, {palette: ['ff6161']}, 'Coral/algae');

// Area of coral/algae inside each buffer: each pixel becomes its area (m2),
// then reduceRegions sums those areas for every buffered station
var coral_area = coral
  .multiply(ee.Image.pixelArea())
  .reduceRegions({
    collection: bufferedStations,
    reducer: ee.Reducer.sum(),
    scale: 5
  });

// ---------------------------------------------------------------------
// 5. RESULTS AND EXPORT
// ---------------------------------------------------------------------
// Sort so the station with the MOST coral is first (false = descending)
var coral_table = coral_area
  .sort('sum', false)
  .select(['Station', 'sum'], ['Station', 'Coral_area_m2'], false);

print('Coral/algae area (m2) within 800 m of each station, best station first', coral_table);
print('Stations (best first):', coral_table.aggregate_array('Station'));
print('Coral/algae area m2 (best first):', coral_table.aggregate_array('Coral_area_m2'));

// Export the table as a CSV to Google Drive (run it from the Tasks tab)
Export.table.toDrive({
  collection: coral_table,
  description: 'exportToDrive',
  fileNamePrefix: 'research_stations',
  fileFormat: 'CSV'
});
