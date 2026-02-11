// Ensure we're in a browser environment before doing anything else
if (typeof window === 'undefined' || typeof document === 'undefined') {
  throw new Error('This code must run in a browser environment');
}

// Force browser environment for Stencil
if (typeof globalThis !== 'undefined') {
  globalThis.__STENCIL_BROWSER__ = true;
  globalThis.__STENCIL_NODE__ = false;
}

// Polyfill for :has() selector support check to prevent errors
if (typeof document !== 'undefined' && document.querySelector) {
  const originalQuerySelector = document.querySelector;
  document.querySelector = function(selector) {
    try {
      return originalQuerySelector.call(this, selector);
    } catch (e) {
      if (selector.includes(':has(') && selector.includes(':jqfake')) {
        // This is the Stencil feature detection query - simulate a successful query
        return document.createElement('div'); // Return a dummy element
      }
      throw e; // Re-throw other errors
    }
  };
}

// Wait for DOM to be ready before any Stencil components can initialize
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM ready, safe to initialize Stencil components');
  });
}

import ArcGISMap from "@arcgis/core/Map";

import MapView from "@arcgis/core/views/MapView.js";

import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer";

import Graphic from "@arcgis/core/Graphic";

import Search from "@arcgis/core/widgets/Search";

import esriConfig from "@arcgis/core/config";

import Layer from "@arcgis/core/layers/Layer";

import Extent from "@arcgis/core/geometry/Extent";

import Query from "@arcgis/core/rest/support/Query";

import FeatureLayer from "@arcgis/core/layers/FeatureLayer";

import SpatialReference from "@arcgis/core/geometry/SpatialReference";

import Popup from "@arcgis/core/widgets/Popup.js";

import Accessor from "@arcgis/core/core/Accessor.js";
import BaseLayerViewGL2D from "@arcgis/core/views/2d/layers/BaseLayerViewGL2D.js";
import * as externalRenderers from "@arcgis/core/views/3d/externalRenderers.js";

import SimpleBar from "simplebar";
import "simplebar/dist/simplebar.css";
import ResizeObserver from "resize-observer-polyfill";

import { DeckLayer } from "@deck.gl/arcgis";

import Packery from "packery";

import Masonry from "masonry-layout";

import 'gridstack/dist/gridstack.min.css';
import { GridStack } from 'gridstack';


esriConfig.apiKey =
  "ESRI_API_KEY_PLACEHOLDER";

const userAgent = "ty@teiyg.com";

const domainName = "api.tesko.io";

window.ResizeObserver = ResizeObserver;

document.documentElement.style.setProperty('--vh', '1vh');
document.documentElement.style.setProperty('--vw', '1vw');

function getViewportUnitInPixels(unit = 'vh') {
    const property = `--${unit}`;
    const value = getComputedStyle(document.documentElement)
        .getPropertyValue(property);
    return parseFloat(value);
}


async function getIPAddress() {
  try {
    const response = await fetch("https://ifconfig.me/ip");
    const ip = await response.text();
    console.log(`IP Address: ${ip}`);
    return ip;
  } catch (error) {
    console.error("Error fetching IP:", error);
    return null; // Return null in case of an error
  }
}

async function getLatLong(ip, view) {
  const accessToken = "GEO_TOKEN_PLACEHOLDER";

  const url = `https://${domainName}/getCurrentPos`;

  fetch(url)
    .then((response) => {
      console.log("RESPONSE : ");
      console.log(response);
      const respJson = response.json();
      console.log(respJson);
      return respJson; // This parses the response as JSON
    })
    .then((data) => {
      console.log("Received response:", data);
      view.center = [parseFloat(data.longitude), parseFloat(data.latitude)];
      console.log("Map center updated to:", view.center);
      return [parseFloat(data.latitude), parseFloat(data.longitude)];
    })
    .catch((error) => {
      console.error("There was a problem with your fetch operation:", error);
      return [null, null];
    });
}

async function fetchGTFSFeeds(latitude, longitude, radius_km) {
  console.log("IN FETCHGTFSFEEDS");

  const url = `https://${domainName}/getFeeds?latitude=${latitude}&longitude=${longitude}&radius_km=${radius_km}`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Network response was not ok " + response.statusText);
    }
    const text = await response.text();
    // document.getElementById('output').innerText = text;
    console.log("GET GTFS FEEDS RETURNED : ", text);
  } catch (error) {
    console.error("There has been a problem with your fetch operation:", error);
    document.getElementById("output").innerText = "Error: " + error;
  }
}

async function initializeMap() {
  try {
    const ip = getIPAddress();
    var latitude = 90;
    var longitude = 45;

    const lat_NY = 40.7128;

    const lon_NY = -74.006;

    const lat_LDN = 51.5074;

    const lon_LDN = -0.1278;

    const lat_VNA = 48.210033;

    const lon_VNA = 16.363449;

    const radius_km = 15;

    //fetchGTFSFeeds(lat_NY, lon_NY, radius_km);

    //fetchGTFSFeeds(lat_LDN, lon_LDN, radius_km);

    //fetchGTFSFeeds(lat_VNA, lon_VNA, radius_km);

    async function fetchNearestTrainStation(latitude, longitude) {
      try {
        const response = await fetch(
          `https://v6.db.transport.rest/locations?latitude=${latitude}&longitude=${longitude}&results=1&type=station`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
          },
        );
        const data = await response.json();

        if (data.length > 0) {
          const station = data[0];
          console.log(
            "Nearest Train Station:",
            station.name || "Unnamed Station",
          );

          const point = {
            type: "point", // Create a point
            longitude: station.location.longitude,
            latitude: station.location.latitude,
          };

          const markerSymbol = {
            type: "simple-marker",
            color: [226, 119, 40], // Orange
            outline: {
              color: [255, 255, 255], // White
              width: 2,
            },
          };

          const pointGraphic = new Graphic({
            geometry: point,
            symbol: markerSymbol,
          });

          graphicsLayer.add(pointGraphic);
        } else {
          console.log("No train stations found.");
        }
      } catch (error) {
        console.error("Error fetching train stations:", error);
      }
    }

    async function getStationInfo(stationQuery) {
      try {
        // Fetch station information
        const response = await fetch(
          `https://v6.db.transport.rest/stations?query=${encodeURIComponent(stationQuery)}&limit=3&fuzzy=false&completion=true`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
          },
        );
        const stations = await response.json();

        if (stations.length === 0) {
          console.error("No stations found.");
          return;
        }

        console.log("number of stations");
        console.log(stations.length);

        const entries = Object.entries(stations);
        const [stationId, stationJson] = entries[0];

        return stationJson;
      } catch (error) {
        console.error("Error fetching station information:", error);
      }
    }

    function parseTime(time) {
      const [hours, minutes] = time.split(":");
      let parsedHours = parseInt(hours, 10);
      let parsedMinutes = parseInt(minutes, 10);
      return parsedHours * 60 + parsedMinutes;
    }

    function convertTo24Hour(time) {
      const [hours, minutes] = time.split(":");
      return `${hours.padStart(2, "0")}:${minutes.padStart(2, "0")}`;
    }

    function calculateDailyOpenTime(open, close) {
      const openTime = convertTo24Hour(open);
      const closeTime = convertTo24Hour(close);

      const openMinutes = parseTime(openTime);
      const closeMinutes = parseTime(closeTime);

      return closeMinutes > openMinutes
        ? closeMinutes - openMinutes
        : 24 * 60 - openMinutes + closeMinutes;
    }

    function getDayRange(startDay, endDay) {
      const days = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
      const startIndex = days.indexOf(startDay);
      const endIndex = days.indexOf(endDay);

      if (startIndex <= endIndex) {
        return days.slice(startIndex, endIndex + 1);
      } else {
        return [...days.slice(startIndex), ...days.slice(0, endIndex + 1)];
      }
    }

    function calculateWeeklyOpenTime(openingHours) {
      if (openingHours.includes("24/7")) {
        return 7 * 24 * 60; // 7 days, 24 hours each
      }

      const timePattern = /(\w{2})(?:-(\w{2}))?\s(\d{2}:\d{2})-(\d{2}:\d{2})/g;
      let totalOpenMinutes = 0;
      let match;

      while ((match = timePattern.exec(openingHours)) !== null) {
        const [_, startDay, endDay, openTime, closeTime] = match;

        if (endDay) {
          const dayRange = getDayRange(startDay, endDay);
          totalOpenMinutes +=
            dayRange.length * calculateDailyOpenTime(openTime, closeTime);
        } else {
          totalOpenMinutes += calculateDailyOpenTime(openTime, closeTime);
        }
      }

      return totalOpenMinutes;
    }

    function getColor(totalOpenTime, minTime, maxTime) {
      const darkRed = [139, 0, 0]; // Dark red
      const lightRed = [255, 204, 204]; // Light red

      const ratio = (totalOpenTime - minTime) / (maxTime - minTime);
      return darkRed.map((component, index) =>
        Math.round(component + ratio * (lightRed[index] - component)),
      );
    }

    function sortData(data) {
      data.forEach((element) => {
        const openingHours = element.opening_hours;
        if (openingHours) {
          element.totalOpenTime = calculateWeeklyOpenTime(openingHours);
          element.isOpen24Hours =
            openingHours.includes("24/7") ||
            /(\w{2})(?:-(\w{2}))?\s00:00-24:00/.test(openingHours);
        }
      });

      const filtered = data.filter(
        (item) => item.totalOpenTime !== undefined && item.totalOpenTime !== 0,
      );

      const minTime = Math.min(...filtered.map((item) => item.totalOpenTime));
      const maxTime = Math.max(...filtered.map((item) => item.totalOpenTime));

      const sorted = filtered.slice().sort((a, b) => {
        if (a.isOpen24Hours && !b.isOpen24Hours) return -1;
        if (!a.isOpen24Hours && b.isOpen24Hours) return 1;
        return b.totalOpenTime - a.totalOpenTime;
      });

      // Set colors: 24-hour places green, top 10 bright red, others gradient
      sorted.forEach((item, index) => {
        if (item.isOpen24Hours) {
          item.color = [0, 255, 0]; // Green
        } else if (index < 10) {
          item.color = [255, 0, 0]; // Bright red
        } else {
          item.color = getColor(item.totalOpenTime, minTime, maxTime);
        }
      });

      return sorted;
    }

    // Function to create an overlay div
    function createOverlayDiv(content) {
      const overlayDiv = document.createElement("div");
      overlayDiv.style.position = "absolute";
      overlayDiv.style.backgroundColor = "white";
      overlayDiv.style.border = "1px solid black";
      overlayDiv.style.padding = "10px";
      overlayDiv.style.display = "none";
      overlayDiv.innerHTML = content;
      document.body.appendChild(overlayDiv);
      return overlayDiv;
    }

    // Function to show overlay
    function showOverlay(overlayDiv, event) {
      overlayDiv.style.left = `${event.clientX}px`;
      overlayDiv.style.top = `${event.clientY}px`;
      overlayDiv.style.display = "block";
    }

    // Function to hide overlay
    function hideOverlay(overlayDiv) {
      overlayDiv.style.display = "none";
    }

    // Assuming mapView is your ArcGIS MapView and points is the array of points data
    function addHoverEffect(mapView, points) {
      points.forEach((point) => {
        const overlayDiv = createOverlayDiv(
          `Name: ${point.name}<br>Description: ${point.description}`,
        );

        mapView.on("pointer-move", (event) => {
          mapView.hitTest(event).then((response) => {
            const graphic = response.results.find(
              (result) => result.graphic === pointGraphic,
            );
            if (graphic) {
              showOverlay(overlayDiv, event);
            } else {
              hideOverlay(overlayDiv);
            }
          });
        });
      });
    }

    ////////////////////////  google places api
    //
    ////	     const placeDetailsUrl = `https://${domainName}/placedetails?place_id=${encodeURIComponent(place.id)}`;
    ////
    ////             try {
    ////
    ////                 const response = await fetchWithLogging(placeDetailsUrl, {
    ////                     method: 'POST',
    ////                     headers: {
    ////                         'Accept': 'application/json',
    ////                     }
    ////                 });
    ////
    ////                 if (!response.ok) {
    ////                     throw new Error(`Network response was not ok: ${response.statusText}`);
    ////                 }
    ////
    ////		 var response_json = await response.json();
    ////
    ////		 response_json.location_coords = place.geometry.location;
    ////
    ////		 console.log( "RESPONSE JSON IN PLACEDETAILS ", response_json);
    ////
    ////
    ////                 return await response_json;
    ////	     }
    ////
    ////             catch (error) {
    ////
    ////               console.error('Error fetching place details ', error);
    ////
    ///            }
    ///

    ///////////////////////
    //

    function measureTime(fn, param) {
      const start = performance.now();

      console.log("MEASURETIME DATA BEFORE SORT  ", param);

      const result = fn(param);

      console.log("MEASURETIME DATA AFTER SORT  ", result);

      const end = performance.now();
      const duration = end - start;
      console.log(
        `Function ${fn.name} executed in ${duration.toFixed(3)} milliseconds`,
      );
      return result;
    }

    async function measureTimeAsync(fn, param) {
      const start = performance.now();
      const result = await fn(param);
      const end = performance.now();
      const duration = end - start;
      console.log(
        `Function ${fn.name} executed in ${duration.toFixed(3)} milliseconds`,
      );
      return result;
    }

    async function fetchSortedData(data) {
      try {
        const sortPlacesDataUrl = `https://${domainName}/sortPlacesData`;

        const response = await fetch(sortPlacesDataUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data.results),
        });

        if (!response.ok) {
          throw new Error(`SORT DATA HTTP error! status: ${response.status}`);
        }

        const sortedData = await response.json();
        console.log("SORTED DATA FrOM SERVE:", sortedData);
        return sortedData;
      } catch (error) {
        console.error("Error calling sortPlacesData endpoint:", error);
      }
    }

    async function queryOverpassAPI(lat, lon, radius) {
      const overpassUrl = "https://overpass-api.de/api/interpreter";
      const query = `[out:json];(node["public_transport"="station"](around:${radius},${lat},${lon}););out;`;

      const response = await fetch(
        `${overpassUrl}?data=${encodeURIComponent(query)}`,
      );
      const data = await response.json();
      return data.elements.map((element) => ({
        lat: element.lat,
        lon: element.lon,
      }));
    }

    async function queryOSRMAPI(start, end) {
      const osrmUrl = `https://router.project-osrm.org/route/v1/foot/${start.lon},${start.lat};${end.lon},${end.lat}?overview=full&geometries=geojson&steps=true`;
      const response = await fetch(osrmUrl);
      const data = await response.json();
      return data.routes[0];
    }

    async function findNearestStation(start) {
      const radius = 1000; // 1km radius
      const stations = await queryOverpassAPI(start.lat, start.lon, radius);

      let nearestStation = null;
      let shortestDistance = Infinity;
      let shortestRoute = null;

      for (const station of stations) {
        const route = await queryOSRMAPI(start, station);
        if (route.distance < shortestDistance) {
          shortestDistance = route.distance;
          nearestStation = station;
          shortestRoute = route;
        }
      }

      return { nearestStation, shortestRoute };
    }

    async function removeRoute(glayer) {
      console.log("REMOVE RROUTE GRAPHICSLAYER");

      const testGr = new Graphic({
        geometry: {
          type: "point",
          latitude: 63.6,
          longitude: 48.19,
        },
        symbol: {
          type: "simple-marker",
          color: "red",
          size: "8px",
        },
      });
      graphicsLayer.add(testGr);

      console.log(glayer);

      //graphicsLayer.removeAll();
    }

    async function addPlotRoute(event, graphicsLayer, view) {
      console.log("GLAYER in addPlotRoute");
      console.log(graphicsLayer);

      await removeRoute(graphicsLayer);

      const start = {
        lat: event.mapPoint.latitude,
        lon: event.mapPoint.longitude,
      };

      const { nearestStation, shortestRoute } = await findNearestStation(start);

      if (!nearestStation || !shortestRoute) {
        console.error("No stations found or route calculation failed.");
        return;
      }

      // Add start point
      graphicsLayer.add(
        new Graphic({
          geometry: {
            type: "point",
            latitude: start.lat,
            longitude: start.lon,
          },
          symbol: {
            type: "simple-marker",
            color: "blue",
            size: "8px",
          },
          attributes: {
            name: "start",
          },
          popupTemplate: {
            title: "{name}",
            content: "",
          },
        }),
      );

      // Add nearest station point
      nearestStationGraphic = new Graphic({
        geometry: {
          type: "point",
          latitude: nearestStation.lat,
          longitude: nearestStation.lon,
        },
        symbol: {
          type: "simple-marker",
          color: "red",
          size: "8px",
        },
        attributes: {
          name: "Nearest Station",
        },
        popupTemplate: {
          title: "{name}",
          content: "This is the nearest station.",
        },
      });
      graphicsLayer.add(nearestStationGraphic);

      // Add route
      routeGraphic = new Graphic({
        geometry: {
          type: "polyline",
          paths: shortestRoute.geometry.coordinates,
        },
        symbol: {
          type: "simple-line",
          color: "green",
          width: 4,
        },
      });
      graphicsLayer.add(routeGraphic);

      //// Zoom to the route
      //view.goTo({
      //    target: routeGraphic.geometry.extent.expand(1.5),
      //    duration: 2000
      //});

      //console.log("Route plotted successfully!");
    }

    async function fetchPlacesDetails(data) {
      // const placeDetailsPromises = data.results.map(async (place) => {

      //     console.log("RESULTS DATA IN FETCHPLACEDETAILS \n" , place , "\n");

      //     console.log("PLACENAME \n" , place.name , "\n");

      //     console.log("PLACEID \n" , place.id , "\n");

      //     console.log("OPENING HRS \n" , place.opening_hours , "\n");

      // });

      //const placesDetails = await Promise.all(placeDetailsPromises);

      const sorted_data = measureTime(sortData, data.results);

      console.log("PLACESDETAILS AFTER SORT>>>");
      console.log(sorted_data);

      return sorted_data;
    }

    function fetchWithLogging(url, options = {}) {
      const method = options.method || "GET";
      const headers = options.headers || {};
      const body = options.body || "";

      let headersString = "";
      for (const [key, value] of Object.entries(headers)) {
        headersString += `${key}: ${value}\n`;
      }

      const requestString = `${method} ${url}\n${headersString}\n${body}`;
      console.log("Fetch request string:", requestString);

      return fetch(url, options);
    }

    async function getPlaces(location, radius) {
      console.log("CALLING GETPLACES");

      //const LOCATION = "51.5074,-0.1278";

      //const radius = "5000";

      const type = "restaurant";

      const nearbySearchUrl = `https://${domainName}/nearbysearch?location=${location}&radius=${radius}&type=${type}`;

      var response = await fetchWithLogging(nearbySearchUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
      if (!response.ok) {
        throw new Error("Network response was not ok");
      }
      const data = await response.json();

      console.log(data);
      console.log("DATA LENGTH : ", data.results.length);

      var fetchedData = await fetchPlacesDetails(data);

      console.log("FETCHED DATA in GETPLACES >>>>>>>>>>>");

      console.log(fetchedData);

      return fetchedData;
    }

    //function prepareTripsLayerData(stopovers) {
    //  // Define a base timestamp for relative timing in animations
    //  const baseTimestamp = new Date("2024-06-02T00:00:00Z").getTime();
    //
    //  // Transform stopover data into the required format
    //  const tripsData = stopovers.map(stop => ({
    //    coordinates: [stop.location.longitude, stop.location.latitude],
    //    timestamp: new Date(stop.plannedDeparture).getTime() - baseTimestamp
    //  }));
    //
    //  // Wrap the waypoints into a trips object for the TripsLayer
    //  const formattedTrip = [{
    //    waypoints: tripsData
    //  }];
    //
    //  return formattedTrip;
    //}

    function prepareTripsLayerData(stop1, stop2) {
      // Define a base timestamp for relative timing in animations
      const baseTimestamp = new Date("2024-06-02T00:00:00Z").getTime();

      // Define the total duration for the animation in milliseconds
      const totalDuration = 800; // 0.8 seconds expressed in milliseconds

      console.log("STOP1");

      console.log(stop1);

      // Create the trips data using the two provided stops
      const tripsData = [
        {
          coordinates: [
            stop1.stop.location.longitude,
            stop1.stop.location.latitude,
          ],
          timestamp: new Date(stop1.plannedDeparture).getTime() - baseTimestamp,
        },
        {
          coordinates: [
            stop2.stop.location.longitude,
            stop2.stop.location.latitude,
          ],
          timestamp:
            new Date(stop1.plannedDeparture).getTime() -
            baseTimestamp +
            totalDuration,
        },
      ];

      // Wrap the waypoints into a trips object for the TripsLayer
      const formattedTrip = [
        {
          waypoints: tripsData,
        },
      ];

      return formattedTrip;
    }

    ////  function prepareTripsLayerData(stopovers) {
    ////    // Define a base timestamp for relative timing in animations
    ////    const baseTimestamp = new Date("2024-06-02T00:00:00Z").getTime();

    ////    console.log("STOPOVERS:")
    ////    console.log(stopovers)

    ////    return stopovers.map(stop => ({

    ////      //coordinates: [stop.location.longitude, stop.location.latitude],
    ////
    ////      coordinates: [90, 0],
    ////      timestamp: new Date(stop.plannedDeparture).getTime() - baseTimestamp
    ////    }));
    ////  }

    ///?    function updateTripsLayerData(newData, deckLayer) {
    ///?      // Find the existing TripsLayer within the DeckLayer
    ///?      //const existingLayer = deckLayer.layers.find(layer => layer.id === 'TripsLayer');
    ///?
    ///?      //if (existingLayer) {
    ///?      //  // Update the data directly if the layer exists
    ///?      //  existingLayer.props.data = newData;
    ///?      //
    ///?      //  // Trigger re-render if necessary; This step might vary based on your actual environment setup
    ///?      //  deckLayer.deckInstance.setProps({
    ///?      //    layers: deckLayer.layers.slice() // Create a shallow copy of layers array to trigger update
    ///?      //  });
    ///?      //} else {
    ///?        // If no existing layer found, create a new one and set it
    ///?	    //
    ///?        const newTripsLayer = new TripsLayer({
    ///?          id: 'TripsLayer',
    ///?          data: newData,
    ///?          getPath: d => d.waypoints.map(p => p.coordinates),
    ///?          getTimestamps: d => d.waypoints.map(p => p.timestamp),
    ///?          getColor: [253, 128, 93],
    ///?          currentTime: 500,
    ///?          trailLength: 600,
    ///?          capRounded: true,
    ///?          jointRounded: true,
    ///?          widthMinPixels: 8
    ///?        });
    ///?
    ///?        //deckLayer.setProps({
    ///?        //    layers: newTripsLayer
    ///?        //});
    ///?
    ///?        deckLayer.deck.layers = newTripsLayer;
    ///?
    ///?        //deckLayer.layers.push(newTripsLayer); // Assuming you can directly modify the layers array
    ///?        //deckLayer.deckInstance.setProps({ // Update the Deck instance with new layers array
    ///?        //  layers: deckLayer.layers.slice()
    ///?        //});
    ///?
    ///?      //}
    ///?    }
    //
    //
    //

    async function addPoints(places_data, graphics_layer, mapview) {
      if (places_data) {
        places_data.forEach(function (point) {
          //console.log( "ADDPOINTS LAT LNG " );
          //   console.log( "ADDPOINTS lng ", point.geometry.location.lng);
          //   console.log( "ADDPOINTS lat ", point.geometry.location.lat);

          //   console.log( "ADDPOINTS color ", point.color);

          //var pointGeometry = {
          //    type: "point",
          //    longitude: point.location_coords.lng,
          //    latitude: point.location_coords.lat,
          //    radius: 50,
          //};

          var pointGeometry = {
            type: "point",
            longitude: point.geometry.location.lng,
            latitude: point.geometry.location.lat,
            radius: 50,
          };

          var markerSymbol = {
            type: "simple-marker",
            color: [point.color[0], point.color[1], point.color[2]],
            size: "15px",
            style: "diamond",
            outline: {
              color: [0, 0, 0],
              width: 2,
            },
          };

          var pointGraphic = new Graphic({
            geometry: pointGeometry,
            symbol: markerSymbol,
            attributes: {
              //Name: point.result.name,
              Name: point.name,
              //Description: point.description
              Description: point.opening_hours,
            },
          });

          graphics_layer.add(pointGraphic);
        });

        mapview.on("click", function (event) {
          mapview.hitTest(event).then(function (response) {
            if (response.results.length) {
              console.log("results length ", response.results.length);

              console.log("RESULTS >>>>>>  ", response.results);

              //console.log(result.graphic === pointGraphic);

              console.log("event mapPoint to string");
              console.log(event.mapPoint.x, event.mapPoint.y);

              var result = null;

              var entry = response.results[0];
              console.log(entry.mapPoint.x, entry.mapPoint.y);
              if (
                entry.mapPoint.x == event.mapPoint.x &&
                entry.mapPoint.y == event.mapPoint.y
              ) {
                console.log("POINTS ARE EQUAL");
                result = entry;
              }

              console.log("map point");
              console.log(result.mapPoint);

              if (result) {
                var attributes = result.graphic.attributes;

                console.log("ATTRIBUTES");
                console.log(attributes);

                const popup = new Popup({
                  view: mapview,
                  visible: true,
                  location: {
                    latitude: result.mapPoint.x,
                    longitude: result.mapPoint.y,
                  },
                  content: `${attributes.Name}\n${attributes.Description}`,
                });

                const popups = document.querySelectorAll(".esri-popup");

                popups.forEach(function (pp) {
                  pp.remove();
                });

                mapview.ui.add(popup);

                mapview.openPopup();
              } else {
                console.log("no matches");
              }
            }
          });
        });

        mapview.zoom -= 1;
      }
    }

    async function getNextHourDepartures(stationName, deck_layer, graphicsLyr) {
      try {
        // Get the first station from the search results
        const station = await getStationInfo(stationName);

        if (!station) {
          return;
        }

        console.log("STATION ID for ", stationName, "getNextHourDepartures");
        console.log(station);

        const response = await fetch(
          `https://v6.db.transport.rest/stops/${station.id}/departures?duration=180`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
          },
        );
        const departuresJson = await response.json();

        console.log(`Trains leaving from ${station.name} in the next hour:`);
        console.log(departuresJson);

        // Iterate through departures
        for (const departure of departuresJson.departures) {
          const tripResponse = await fetch(
            `https://v6.db.transport.rest/trips/${departure.tripId}??stopovers=true&remarks=true&polyline=true&language=en`,
            {
              method: "GET",
              headers: {
                Accept: "application/json",
              },
            },
          );
          const tripDetails = await tripResponse.json();

          if (tripDetails.trip) {
            console.log("TRIPDETAILS");

            console.log(tripDetails.trip);

            plotLine(tripDetails.trip, graphicsLyr);

            const finalStop = tripDetails.trip.destination.name;
            const startTime = new Date(tripDetails.trip.departure);
            const endTime = new Date(tripDetails.trip.arrival);

            const originTimeZone = await getTimeZone(
              departure.stop.location.latitude,
              departure.stop.location.longitude,
            );
            const destinationTimeZone = await getTimeZone(
              tripDetails.trip.destination.location.latitude,
              tripDetails.trip.destination.location.longitude,
            );

            const startTimeFormatted = new Intl.DateTimeFormat("en-US", {
              timeZone: originTimeZone,
              dateStyle: "full",
              timeStyle: "long",
            }).format(startTime);
            const endTimeFormatted = new Intl.DateTimeFormat("en-US", {
              timeZone: destinationTimeZone,
              dateStyle: "full",
              timeStyle: "long",
            }).format(endTime);

            //console.log(`start time: ${startTimeFormatted}`);
            //console.log(`end time: ${endTimeFormatted}`);

            const journeyTime = (endTime - startTime) / 1000 / 60; // convert milliseconds to minutes

            console.log(
              `Final Stop: ${finalStop}, Total Journey Time: ${journeyTime} minutes`,
            );

            const cutOffTime = new Date(
              startTime.getTime() + 3 * 60 * 60 * 1000,
            ); // 3 hours from start

            let startStop = tripDetails.trip.stopovers[0];
            let finalStopLm = tripDetails.trip.stopovers[0];

            for (let stop of tripDetails.trip.stopovers) {
              const arrivalTime = new Date(stop.arrival);
              if (
                arrivalTime <= cutOffTime &&
                arrivalTime > new Date(finalStopLm.arrival)
              ) {
                finalStopLm = stop;
              }
            }

            console.log("Final Stop within 3 hr limit:", finalStopLm.stop.name);
            console.log("This Arrival Time:", finalStopLm.arrival);

            //////      	     //const tripsLayerData = prepareTripsLayerData(tripDetails.trip.stopovers);
            //////
            //////                   //const tripsLayerData = prepareTripsLayerData(startStop, finalStopLm);

            //////      	     //console.log(JSON.stringify(tripsLayerData, null, 2));

            //////                   //updateTripsLayerData(tripsLayerData, deck_layer);
          } else {
            ///////////// console.log(`No trip details available for trip ID: ${departure.tripId}`);
          }
        }
      } catch (error) {
        ///////////////// console.error('Error fetching departures:', error);
      }
    }

    async function getTimeZone(lat, lon) {
      const url = `https://${domainName}/timezone`;

      console.log("calling GETTIMEZONE: ");

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ lat, lon }),
      });

      const data = await response.text();

      console.log("timezone in response: ");
      console.log(data);

      return data;
    }

    //?    const deckLayer = new DeckLayer({
    //?
    //?      //'deck.layers': [
    //?          //new TripsLayer({
    //?          //      id: "trips",
    //?          //      //data: "https://raw.githubusercontent.com/uber-common/deck.gl-data/master/examples/trips/trips-v7.json",
    //?          //      data: [],
    //?          //      getPath: (d) => { return d.path; },
    //?          //      getTimestamps: (d) => { return d.timestamps; },
    //?          //      getColor: (d) => {
    //?          //        if(d.vendor === 0)
    //?          //        {
    //?          //            return [255, 255, 255]
    //?          //        }
    //?          //        if(d.vendor === 1)
    //?          //        {
    //?          //            return [0,255,245]
    //?          //        }
    //?          //      },
    //?          //      opacity: 1.0,
    //?          //      widthMinPixels: 1.5,
    //?          //      rounded: true,
    //?          //      trailLength: 5000,
    //?          //      currentTime: (performance.now() % 22000) / 10,
    //?          //      shadowEnabled: false
    //?          //}),
    //?
    //?      //]
    //?    });

    const map0 = new ArcGISMap({
      basemap: "arcgis/dark-gray",
    });

    const map_berlin = new ArcGISMap({
      basemap: "arcgis/dark-gray",
    });

    const map1 = new ArcGISMap({
      basemap: "streets-night-vector",
    });

    const view_trains = new MapView({
      container: "map0",
      map: map0,
      //center: [latitude, longitude],
      center: [49.9928617, 8.2472526],
      zoom: 11,
    });

    const barsNYView = new MapView({
      container: "map2",

      map: map1,
      center: [-74.006, 40.7128],
      zoom: 13,
    });

    const barsLDNView = new MapView({
      container: "map3",

      map: map1,
      center: [-0.1278, 51.5074],
      zoom: 13,
    });

    const barsVNAView = new MapView({
      container: "map4",
      map: map1,
      center: [16.363449, 48.210033],
      zoom: 13,
    });

    const view_ap = new MapView({
      container: "map1",
      map: map0,
      center: [latitude, longitude],
      zoom: 2,
    });

    const searchWidget = new Search({
      view: view_trains,
    });

    console.log("VIEW TRAINS PROP NAMES");

    console.log(Object.getOwnPropertyNames(view_trains));

    console.log(view_trains.props);

    view_trains.ui.add(searchWidget, {
      position: "top-left",
      index: 2,
    });

    if (ip) {
      var resultt = await getLatLong(ip, view_ap);
    }

    console.log("lat/lon2 : ", latitude, " ", longitude);

    const graphicsLayer0 = new GraphicsLayer();
    map0.add(graphicsLayer0);

    const graphicsLayer_bl = new GraphicsLayer();
    map_berlin.add(graphicsLayer_bl);

    const graphicsLayer_NY = new GraphicsLayer();
    map1.add(graphicsLayer_NY);

    const graphicsLayer_LDN = new GraphicsLayer();
    map1.add(graphicsLayer_LDN);

    const graphicsLayer_VNA = new GraphicsLayer();
    map1.add(graphicsLayer_VNA);

    var places_data_NY = await getPlaces("40.7128,-74.0060", "8000");

    var places_data_LDN = await getPlaces("51.5074,-0.1278", "6000");

    var places_data_VNA = await getPlaces("48.210033,16.363449", "6000");

    console.log("places_data NY before graphics layer");
    console.log(places_data_NY);

    console.log("places_data LDN before graphics layer");
    console.log(places_data_LDN);

    console.log("places_data VNA before graphics layer");
    console.log(places_data_VNA);

    addPoints(places_data_NY, graphicsLayer_NY, barsNYView);

    addPoints(places_data_LDN, graphicsLayer_LDN, barsLDNView);

    addPoints(places_data_VNA, graphicsLayer_VNA, barsVNAView);

    barsNYView.on("click", addPlotRoute);

    barsLDNView.on("click", addPlotRoute);

    barsVNAView.on("click", addPlotRoute);

    function plotLine(geojson, graphicsLyr) {
      const coordinates = geojson.features.map((feature) => {
        return feature.geometry.coordinates;
      });
      const polyline = new Polyline({
        paths: [coordinates],
        spatialReference: { wkid: 4326 },
      });

      const lineGraphic = new Graphic({
        geometry: polyline,
        symbol: {
          type: "simple-line",
          color: [255, 0, 0],
          width: 3,
        },
      });

      graphicsLyr.add(lineGraphic);
    }

    var point = {
      type: "point",
      longitude: 110.36402943937549,
      latitude: 1.5128959885365645,
    };

    var simpleMarkerSymbol = {
      type: "simple-marker",
      color: [226, 119, 40], // orange
      outline: {
        color: [0, 0, 0], // white
        width: 1,
      },
    };

    var pointGraphic = new Graphic({
      geometry: point,
      symbol: simpleMarkerSymbol,
    });

    view_trains.graphics.add(pointGraphic);

    view_trains.on("click", function (event) {
      const point = view_trains.toMap({ x: event.x, y: event.y });

      var lon = point.longitude.toFixed(6);

      var lat = point.latitude.toFixed(6);

      console.log(point);

      console.log("point: ", point);

      console.log("lat/lon: ", lat, "  ", lon);
    });
  } catch (error) {
    console.error("Failed to load the map modules:", error);
  }
}

async function fetchRepos(usrname) {
  const url = `https://${domainName}/getRepos`;
 
  console.log("in fetchrepos ");

  await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ username: usrname }),
  })
    .then((response) => response.json())
    .then((data) => {
      const repoDiv = document.getElementById("repo-box-wrapper");
      var gutterHTML = `<div class='gutter-sizer' ></div>`;
      repoDiv.insertAdjacentHTML("afterbegin", gutterHTML);

      const numElements = data.length;
      var loadedElems = 0;

      console.log("DATA");
      console.log(data);

      data.forEach((entry) => {
        console.log(entry["url"]);
        console.log(entry["updated_at"]);
        console.log(entry["name"]);

        const giturl = entry["url"];
        const updated_at = entry["updated_at"];
        const reponame = entry["name"];
        const p_lang = entry["language"];

        var repoHTML = `<div class='repo-box' id='repo-${reponame}'>
                         <h3>${reponame}</h3>
                           <p>last updated: ${updated_at}</p>
                           <p>${p_lang}</p>
                           <p>${url}</p>
                         </div>`;

        repoDiv.insertAdjacentHTML("afterbegin", repoHTML);

        loadedElems++;
      });

      if (loadedElems == numElements) {
        window.reposloaded = true;
        var iso;

        console.log("loadedElems");


        var msnry = new Masonry("#repo-box-wrapper", {
          itemSelector: ".repo-box",
          columnWidth: ".repo-box",
          percentPosition: true,
          gutter: ".gutter-sizer",
          initLayout: false,
        });

        msnry.on("layoutComplete", function (items) {
          console.log("LAYOUTCOMPLETE");
          console.log(items.length);
        });

        msnry.layout();

        console.log("FETCH REPOS");
      }
    });
}

function responsiveGutter(grid) {
    function updateGutter() {
        const containerWidth = grid.el.clientWidth;
        let gutterSize;
        
        // Responsive gutter sizes
        if (containerWidth < 576) {
            gutterSize = 5; // Mobile
        } else if (containerWidth < 768) {
            gutterSize = 8; // Small tablet
        } else if (containerWidth < 1200) {
            gutterSize = 10; // Tablet/small desktop
        } else {
            gutterSize = 15; // Large desktop
        }
        
        // Apply gutter
        grid.opts.margin = gutterSize;
        
        // Update CSS custom property
        grid.el.style.setProperty('--grid-gutter', `${gutterSize}px`);
        
        grid.batchUpdate();
    }


    // Update on resize
    window.addEventListener('resize', debounce(updateGutter, 150));
    
    // Initial update
    updateGutter();
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}



function setupGridLayoutHandlers(grid) {
    let resizeTimeout;
    
    // Debounced resize handler
    function handleResize() {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            grid.compact();
            grid.batchUpdate();

	    console.log("HANDLE RESIZE CALLED");
        }, 150); // 150ms debounce
    }
    
    // Window resize
    window.addEventListener('resize', handleResize);
    
    // Zoom detection via media queries
    const mediaQuery = window.matchMedia('(resolution: 1dppx)');
    mediaQuery.addListener(() => {
        handleResize();
    });
    
    // ResizeObserver for container changes
    if (window.ResizeObserver) {
        const observer = new ResizeObserver(handleResize);
        observer.observe(grid.el);
    }
}



////  async function fetchPhotoDirs(baseUrl = "https://api.tesko.io") {
////    try {
////      const res = await fetch(`${baseUrl}/getPhotoDir`, {
////        method: "GET",
////        headers: { "Accept": "application/json" }
////      });
////  
////      if (!res.ok) {
////        throw new Error(`HTTP ${res.status} – ${res.statusText}`);
////      }
////  
////      const data = await res.json();
////  
////      // Pretty-print the result
////      console.log("Photo directory contents:");
////      for (const [folder, images] of Object.entries(data)) {
////        console.log(`• ${folder}:`);
////  
////        let boxHTML = `<div class="mult-photo-box" 
////                         <text>TEST TEXT</text>
////                       </div>`;
////  
////        const largeImgBox = document.getElementById("large-image-box");
////  
////        largeImgBox.insertAdjacentHTML("afterbegin", boxHTML);
////  
////        images.forEach(img => { 
////  	      console.log(`   – ${img}`);
////  
////  	      const matches = largeImgBox.querySelectorAll("div.mult-photo-box grid-stack");
////  	      const lastBox = matches.length ? matches[matches.length - 1] : null;
////  
////  	      let photoHTML = `<div class="single-photo-box grid-stack-item">
////         
////                           <img class="grid-stack-item-content"
////                              src="https://api.tesko.io/images/${folder}/${img}"
////                              width="320"
////                              height="180"
////                              loading="lazy"
////                              onerror="this.onerror=null;this.src='https://api.tesko.io/images/${folder}/${img}';"
////                            >
////                          </div>
////  		        `;
////  
////        	       lastBox.insertAdjacentHTML("afterbegin", photoHTML);
////                
////        });
////        
////      }
////  
////      return data;
////    } catch (err) {
////      console.error("Failed to fetch /getPhotoDir:", err);
////      throw err; 
////    }
////  }



const targets = [
    'i-6','i-13','i-22','i-44','i-26','i-17','i-48','i-32','i-54','i-36',
    'i-51','i-60','i-33','i-64','i-59','i-23','i-45','i-27','i-16',
    'i-18','i-53','i-62','i-29','i-57','i-35','i-21','i-25','i-14','i-42',
    'i-4','i-20','i-24','i-52','i-19','i-28','i-63','i-30','i-34'
  ];



//function layout(grid, items = grid.children) {
//  const gutter = 5;
//  const cols = Math.max(1,
//    Math.floor((grid.clientWidth + gutter) / (colW + gutter)));
//  const y = Array(cols).fill(0);          // track column heights
//
//  [...items].forEach(el => {
//    const col = y.indexOf(Math.min(...y));        // shortest column
//    Object.assign(el.style, {
//      position  : 'absolute',
//      width     : `${colW}px`,
//      transform : `translate(${col * (colW + gutter)}px, ${y[col]}px)`
//    });
//    y[col] += el.offsetHeight + gutter;
//  });
//
//  grid.style.position = 'relative';
//  grid.style.height   = `${Math.max(...y)}px`;
//}
//
//
//function addItems(grid, newEls) {
//  newEls.forEach(el => grid.appendChild(el));
//  layout(grid, newEls);                    
//}


const observed = new Set();


const imgBoxMap = new Map();

//imgBoxMap.push(0);


function makeTopmost(topEl) {
  function blocker(e) {
    if (!topEl.contains(e.target)) {
      e.stopPropagation();
      e.preventDefault();
    }
  }

  // Capture phase = before any other listeners
  document.addEventListener('pointerdown', blocker, true);
  document.addEventListener('click', blocker, true);

  return () => {
    document.removeEventListener('pointerdown', blocker, true);
    document.removeEventListener('click', blocker, true);
  };
}


const observer = new IntersectionObserver((entries) => {

  entries.forEach(entry => {

    console.log("entry.target.classList.length", entry.target.classList.length);
    console.log("entry.target.classList", entry.target.classList);
    console.log("entry.targett", entry.target);
 
    console.log("BEFORE MASONRY");
    console.log(entry.target.classList[2]);

    
    if (entry.isIntersecting && !observed.has(entry.target)) {
      //console.log('Visible phototab-container:', entry.target); //nyc

     

      const targetGrid = document.getElementById(`${entry.target.classList[2]}`);
      console.log('scr: TARGETGRID ID :', targetGrid); 


      const tabscroller = document.querySelector('#tab4-scroller');
      const simpleBar = SimpleBar.instances.get(tabscroller);

      const scrollEl = simpleBar.getScrollElement();
      const percBefore = (scrollEl.scrollTop / (scrollEl.scrollHeight - scrollEl.clientHeight)) * 100;
      const scrollBefore = scrollEl.scrollTop;

      console.log("scr: phototab SCROLLperc : ", percBefore); 
      console.log("scr: phototab SCROLLtop : ", scrollBefore); 

      const imgbox = document.querySelector('#large-image-box');

      //const cmScrollTop = imgBoxMap.at(-1) ?? 0;
      let cmScrollTop = 0;
      for (const v of imgBoxMap.values()) cmScrollTop = v;

      const scrollElHeight = targetGrid.scrollHeight;

      let newValue = (scrollElHeight*0.93) - scrollEl.getBoundingClientRect().top;
      newValue += cmScrollTop;
      if(newValue < 0) newValue = 0;

      console.log("scr: pushing value : ", newValue);

      console.log("scr: cmScrollTop before push : ", cmScrollTop);

      console.log("targetGrid id : ", targetGrid.id);
      console.log("targetGrid classlist : ", targetGrid.classList);
      const photoBoxClass = [...targetGrid.classList].find(
	      cls => cls.startsWith('photo-box-')
      );

      console.log("scr: current photobox class ", photoBoxClass);


      imgBoxMap.set(photoBoxClass, newValue);

      
      const grid = GridStack.init({
	  margin: '8px',          
      }, targetGrid);

      grid.compact();
      grid.batchUpdate();

      responsiveGutter(grid); 

      setupGridLayoutHandlers(grid);



      var elem = document.querySelector('.' + entry.target.classList[2]);
      //console.log("visible elem : ", elem);

      const container = elem;
      //const imgContainer = elem.querySelectorAll(`.${entry.target.classList[2]} .single-photo-box`);

      const firstDiv = elem.children[0];
      const firstDivLeft = firstDiv.getBoundingClientRect().left;

      //with border
      const singlePhotoBoxes = Array.from(elem.querySelectorAll(`.${entry.target.classList[2]} .single-photo-box`)); 

      const divImgs = Array.from(elem.querySelectorAll(`.${entry.target.classList[2]} img`)); 


      singlePhotoBoxes.forEach(div => {
         
         const imgBxs = div.querySelectorAll('img');
         const img = imgBxs.length ? imgBxs[imgBxs.length - 1] : null;

         const imgExp = div.parentElement;

         div.addEventListener('click', (e) => { 
                console.log("scaleUp updating");
                console.log("DIV UPDATING");


		const outerContainer = div.parentElement;
		const outerOuterContainer = outerContainer.parentElement;
		console.log("OUTER CONTAINER ", outerContainer);
                outerOuterContainer.classList.remove('image-expansion-container-unexpanded');

		div.classList.add("singleImageBoxClicked");

		/*const vwInPixels = getViewportUnitInPixels('vw'); */

                /*const leftDiff = (div.getBoundingClientRect().left - firstDiv.getBoundingClientRect().left) + vwInPixels;
		console.log("LEFTDIFF : ", leftDiff);*/

                

		const topDiff = div.getBoundingClientRect().top - firstDiv.getBoundingClientRect().top;

		//imgExp.style.setProperty('left', `-${leftDiff}px`,  'important');
		imgExp.style.setProperty('margin-left', `-2vw`,  'important');
		imgExp.style.setProperty('top',  `-${topDiff}px`,   'important')
		

		console.log("NEW IMG EXP CONTAINER : , ", imgExp);

                
                divImgs.forEach(imgDivv => {
                    imgDivv.classList.add("photoImagesNotClicked");
                });

		img.classList.remove("photoImagesNotClicked");
		img.classList.add("photoImagesClicked");

                const tabscroller = document.querySelector('#tab4-scroller');
		const simpleBar = SimpleBar.instances.get(tabscroller);

		const scrollEl = simpleBar.getScrollElement();
                const percBefore = (scrollEl.scrollTop / (scrollEl.scrollHeight - scrollEl.clientHeight)) * 100;
                const scrollBefore = scrollEl.scrollTop;


                const imgBox = document.querySelector('#large-image-box');
                const yclick = (e.clientY - imgBox.getBoundingClientRect().top); //

		const child = e.target.closest('.phototab-container');

                const childPhotoBox = [...child.classList].find(
                        cls => cls.startsWith('photo-box-')
                );

		const valueMatch = imgBoxMap.get(childPhotoBox);

                let bestValue = -Infinity;
                
                for (const v of imgBoxMap.values()) {
                  if (v < valueMatch && v > bestValue) {
                    bestValue = v;
                  }
                }
                
                bestValue = bestValue === -Infinity ? 0 : bestValue;


               // console.log("click position scrolltop : ", yclick); 

               // console.log("orignal click : ", e.clientY); 
               // console.log("imgBox scrolltop : ", imgBox.scrollTop); 

	       // const scrollRem = imgBox.getBoundingClientRect().height - (scrollEl.scrollHeight - scrollEl.scrollTop);
               // console.log("scroll remaining", scrollRem);

                console.log("SCROLL MAP");
		console.log(imgBoxMap);

                //const result = imgBoxMap.reduce(
                //  (best, value, index, arr) => {
                //    // yclick is smaller than everything → clamp to first
                //    if (yclick <= arr[0]) {
                //      return { value: arr[0], index: 0 };
                //    }
                //
                //    // yclick is larger than everything → clamp to last
                //    if (yclick >= arr[arr.length - 1]) {
                //      return { value: arr[arr.length - 1], index: arr.length - 1 };
                //    }
                //
                //    // normal case: largest value < yclick
                //    if (value < yclick && value > best.value) {
                //      return { value, index };
                //    }
                //
                //    return best;
                //  },
                //  { value: -Infinity, index: -1 }
                //);

               
               // const largestKey = result.value;
               // const largestIndex = result.index;

	       // console.log("matching key: ", largestKey);

	       // const newScroll = largestKey; 
	       // console.log("SCROLL UPDATING", newScroll);

               // scrollEl.scrollTop = 0;
                
	//	scrollEl.scrollTop = newScroll;
	
                console.log("scr: SCROLL UPDATING", bestValue);

		scrollEl.scrollTop = bestValue;






                const max = scrollEl.scrollHeight - scrollEl.clientHeight;

                const svgMarkup = `
                  <svg class="overlay" viewBox="0 0 48 48" aria-hidden="true">
                <path d="M0 0 C4.68796317 2.8950501 8.77605467 6.42344712 10.234375 11.89453125 C11.16656452 18.74158704 11.3930195 24.99387098 7.671875 31.01953125 C3.66347868 35.99068326 0.31000422 38.47580101 -6.0078125 39.3359375 C-13.1275177 39.69575056 -18.34453314 39.19135672 -23.98828125 34.640625 C-29.08369757 29.63479842 -30.03494232 26.05750776 -30.390625 19.01953125 C-30.17838344 12.13997715 -28.58962241 7.80486419 -23.765625 2.89453125 C-17.29271618 -2.6344117 -7.84970384 -3.13766411 0 0 Z M-16.765625 11.89453125 C-16.45625 12.47203125 -16.146875 13.04953125 -15.828125 13.64453125 C-13.98580849 17.5459074 -13.98580849 17.5459074 -13.765625 19.89453125 C-15.203125 22.01953125 -15.203125 22.01953125 -16.765625 23.89453125 C-16.765625 24.55453125 -16.765625 25.21453125 -16.765625 25.89453125 C-16.188125 25.58515625 -15.610625 25.27578125 -15.015625 24.95703125 C-11.11424885 23.11471474 -11.11424885 23.11471474 -8.765625 22.89453125 C-6.640625 24.33203125 -6.640625 24.33203125 -4.765625 25.89453125 C-4.105625 25.89453125 -3.445625 25.89453125 -2.765625 25.89453125 C-3.075 25.31703125 -3.384375 24.73953125 -3.703125 24.14453125 C-5.54544151 20.2431551 -5.54544151 20.2431551 -5.765625 17.89453125 C-4.328125 15.76953125 -4.328125 15.76953125 -2.765625 13.89453125 C-2.765625 13.23453125 -2.765625 12.57453125 -2.765625 11.89453125 C-3.343125 12.20390625 -3.920625 12.51328125 -4.515625 12.83203125 C-8.41700115 14.67434776 -8.41700115 14.67434776 -10.765625 14.89453125 C-12.890625 13.45703125 -12.890625 13.45703125 -14.765625 11.89453125 C-15.425625 11.89453125 -16.085625 11.89453125 -16.765625 11.89453125 Z " fill="#306263" transform="translate(33.765625,5.10546875)"/>
                  </svg>
                `;
                
                div.insertAdjacentHTML('beforeend', svgMarkup);
		const closeButton = div.querySelector('svg.overlay');


                closeButton.addEventListener('click', (e) => {

                    console.log("CLOSE CLICKED"); 
		    e.stopPropagation();

		    outerOuterContainer.classList.add('image-expansion-container-unexpanded');
		    outerContainer.setAttribute('style', '');
   
		    console.log("div is " , div);
		    div.setAttribute('style', '');
		    console.log("NEW div is " , div);
  		    closeButton.remove();

 		    div.classList.remove("singleImageBoxClicked");
		    console.log("new div classlist ", div.classList);

		    grid.compact();
	            grid.batchUpdate();

                    divImgs.forEach(imgDivv => {
                       imgDivv.classList.remove("photoImagesNotClicked");
                    });

		    img.classList.remove("photoImagesClicked");

                    console.log("SCROLL UPDATING AGAIN  .. " , scrollBefore);
                    scrollEl.scrollTop = scrollBefore;
                });

		const scaleUpTween = createScaleUp(imgExp, div, img);
		console.log("SCALEUP TWEEN PARAMS div  ", div);
		console.log("SCALEUP TWEEN PARAMS div parent ", div.parentElement);

                scaleUpTween
                  .on('start',    () => console.log('started 🚀'))
                  .on('complete', () => console.log('done ✅'));
                
                scaleUpTween.run()

	    });
      });


  //});




    targets.forEach(cls => {
      document.querySelectorAll(`.${entry.target.classList[2]} img.${cls}`).forEach(img => {

        //console.log("adding rotation");

        //img.classList.add('rotate90');




    
        let current = img.parentElement;
        while (current && current !== elem) {
          if (current.classList.contains('single-photo-box')) {
            //current.classList.add('rotate90');

            console.log("found photobox");
            //msnry.remove(img);
            //msnry.addItems(img);



            break;
          }
          if (current.tagName === 'DIV') {
            //current.classList.add('rotate90');
          }
          current = current.parentElement;
        }
      });

      const newImages = elem.querySelectorAll(`img.${cls}`);
      //console.log("new images appeared", newImages);
      //msnry.remove( newImages );

    });

    

    //  msnry.layoutItems();



      observed.add(entry.target);
    }
  });
}, {
  root: null, // viewport
  threshold: 0.01, // any amount of visibility counts
});

// Watch for newly added .phototab-container divs
const mutationObserver = new MutationObserver(() => {
  document.querySelectorAll('div.phototab-container').forEach(div => {
    if (!observed.has(div)) {
      observer.observe(div);
    }
  });
});

mutationObserver.observe(document.body, {
  childList: true,
  subtree: true,
});






async function onWindowResize (interactable) {
  await interactable.reflow({ name: drag, axis: 'x' });

  await interactable.reflow({
    name: 'resize',
    edges: { left: true, bottom: true },
  });
}






const Ease = {
  linear: function (t) {
    return t
  },
  i1: function (t) {
    return 1 - Math.cos(t * (Math.PI / 2))
  },
  o1: function (t) {
    return Math.sin(t * (Math.PI / 2))
  },
  io1: function (t) {
    return - 0.5 * (Math.cos(Math.PI * t) - 1)
  },
  i2: function (t) {
    return t * t
  },
  o2: function (t) {
    return t * (2 - t)
  },
  io2: function (t) {
    return t < 0.5 ? 2 * t * t : (4 - 2 * t) * t - 1
  },
  i3: function (t) {
    return t * t * t
  },
  o3: function (t) {
    return --t * t * t + 1
  },
  io3: function (t) {
    return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1
  },
  i4: function (t) {
    return t * t * t * t
  },
  o4: function (t) {
    return 1 - --t * t * t * t
  },
  io4: function (t) {
    return t < 0.5 ? 8 * t * t * t * t : 1 - 8 * --t * t * t * t
  },
  i5: function (t) {
    return t * t * t * t * t
  },
  o5: function (t) {
    return 1 + --t * t * t * t * t
  },
  io5: function (t) {
    return t < 0.5 ? 16 * t * t * t * t * t : 1 + 16 * --t * t * t * t * t
  },
  i6: function (t) {
    return 0 === t ? 0 : Math.pow(2, 10 * (t - 1))
  },
  o6: function (t) {
    return 1 === t ? 1 : 1 - Math.pow(2, - 10 * t)
  },
  io6: function (t) {
    return 0 === t ? 0 : 1 === t ? 1 : (t /= 0.5) < 1 ? 0.5 * Math.pow(2, 10 * (t - 1))  : 0.5 * (2 - Math.pow(2, - 10 * --t))
  }
}

function Raf (from, to) {

  this._duration = undefined
  this._ease = function (x) {return x}

  this._onStart = undefined;
  this._onUpdate = undefined;
  this._onComplete = undefined;

  this._tick = function (start, now) {
    if (now - start < this._duration) {
      const progress = this._ease((now - start) / this._duration);
      window.requestAnimationFrame(t => this._tick(start, t));
      this._update(progress);
    } else {
      this._update(1);
      this._onComplete && this._onComplete();
    }
  }

  this._update = function (progress) {
    const isObject = (fromObj, toObj) => {
      const keys = Object.keys(fromObj);

      let v = {};

      keys.map(key => v[key] = Lerp(fromObj[key], toObj[key], progress));

      return v;
    }

    const isNumber = (fromNum, toNum) => {
      return Lerp(fromNum, toNum, progress)
    }

    const amount = Is["obj"](from) ? isObject(from, to):
    /*otherwise*/                    isNumber(from, to);

    this._onUpdate && this._onUpdate(amount, progress);
  }

  this.run = function () {
    this._onStart && this._onStart();
    window.requestAnimationFrame(x => this._tick(x, x));
  }

  this.duration = function (time) {
     return {...this, _duration: time};
  }

  this.ease = function (ease) {
     return {...this, _ease: ease};
  }

  this.on = function (hook, callback) {
    return hook == 'update'   ? {...this, _onUpdate: callback} :
           hook == 'start'    ? {...this, _onStart: callback} :
           hook == 'complete' ? {...this, _onComplete: callback} :
           /*otherwise*/            this;
  }
}

const T = (el, x, y, unit = "%") => {
  el.style.willChange = "transform";
  el.style.transform = "translate3d(" + x + unit + "," + y + unit + ",0)";
}

const Lerp = (start, end, progress) => {
  return start * (1 - progress) + end * progress
}

 const Is = {
   str: function (t) {
     return 'string' == typeof t
   },
   obj: function (t) {
     return t === Object(t)
   },
   arr: function (t) {
     return t.constructor === Array
   },
   def: function (t) {
     return void 0 !== t
   },
   und: function (t) {
     return void 0 === t
   }
 }

function getQuadraticBezierXYatPercent(startPt,controlPt,endPt,percent) {
    var x = Math.pow(1-percent,2) * startPt.x + 2 * (1-percent) * percent * controlPt.x + Math.pow(percent,2) * endPt.x; 
    var y = Math.pow(1-percent,2) * startPt.y + 2 * (1-percent) * percent * controlPt.y + Math.pow(percent,2) * endPt.y; 
    return( {x:x,y:y} );
}



function createScaleUp(elemEl, imgContainerEl, imgEl) {
  return new Raf(
    { x: 0, y: 0, scaleX: 0.1, scaleY: 0.25, containerScale: 0.2, op: 0 },
    { x: 0,  y: 0, scaleX: 1,   scaleY: 1,    containerScale: 1,   op: 1 }
  )
    .duration(1000)
    .ease(Ease.io6)
    .on('update', ({ y, scaleX, scaleY, containerScale, op }, progress) => {
      const { x: x1, y: y1 } = getQuadraticBezierXYatPercent(
        { x: 20, y: -20 },
        { x: 10, y: 30 },
        { x: 0,  y: 0 },
        progress
      );
      elemEl.style.transform = `translate(${x1}vw, ${y1}vh) scale(${scaleX}, ${scaleY})`;
      imgContainerEl.style.transform = `scale(${containerScale})`;
      imgEl.style.transform = `scale(${1 / scaleX}, ${1 / scaleY})`;

    });
}


function createScaleDown (imgEl, imgContainerEl, elemEl) {
  return new Raf(
    /* from  */ { x: 0,  y: 0,  scaleX: 1,   scaleY: 1,   containerScale: 1,   op: 0 },
    /* to    */ { x: 0, y: 0, scaleX: 0.25, scaleY: 0.25, containerScale: 0.2, op: 1 }
  )
    .duration(1000)
    .ease(Ease.io6)
    .on('update', ({ y, scaleX, scaleY, containerScale, op }, progress) => {
      const { x: x1, y: y1 } = getQuadraticBezierXYatPercent(
        { x: 0,  y: 0 },
        { x: 10, y: 30 },
        { x: 20, y: -20 },
        progress
      );

      //elemEl.style.transform  = `translate(${x1}vw, ${y1}vh) scale(${scaleX}, ${scaleY})`;
      
      //imgContainerEl.style.transform = `scale(${containerScale})`;

      imgContainerEl.style.transform = `scale(0)`;
      elemEl.style.transform  = `scale(1)`;


      imgEl.style.transform = `scale(${1 / scaleX}, ${1 / scaleY})`;

      //imgContainerEl.removeAttribute('style');  
      //elemEl.removeAttribute('style');  

      console.log("removed style attribute");

    });
}



window.addEventListener('DOMContentLoaded', async () => {

    try {

	 console.log("dom content loaded");

         fetchRepos("tgys");

         new SimpleBar(document.getElementById("tab5-scroller"), { autoHide: false });

         new SimpleBar(document.getElementById("tab2-wrapper"), { autoHide: false });

         new SimpleBar(document.getElementById("tab4-scroller"), { autoHide: false });


         //const largeImgBox = document.getElementById("large-image-box");

         //await fetchPhotoDirs().catch(() => { "failed to fetch photo dirs" });

         initializeMap();

         const scrollContainer = document.querySelector('#large-image-box');

         scrollContainer.querySelectorAll('div.phototab-container').forEach(div => {
           if (!observed.has(div)) {
             observer.observe(div);
           }
         });


/////               await waitForPhotoBoxes().then(boxes => {
/////                 console.log(`${boxes.length} photo box(es) ready`);
/////                 if(boxes.length > 0){
///// 	             boxes.forEach((box) => {
///// 	                console.log("TAB4 BOX LOOP ++++++++++++++++++", box);
///// 	                // rotateDivs(box);
///// 
/////                       
///// 
///// 	                let container = null;
/////                         let imgContainer = null;
/////                         let img = null;
/////        
/////                         console.log("----------------------------------THIS BOX ---------------------------------------------------");
/////                         console.log(box);
///// 
///// 	                
///// 	                console.log("THIS GRIDCOUNT");
///// 
/////        
/////                      ///    targets.forEach(cls => {
/////                      ///         box.querySelectorAll(`img.${cls}`).forEach(img => {
/////                      ///           // Rotate the image
/////                      ///           img.classList.add('rotate90');
/////                      ///       
/////                      ///           // Traverse up through div parents until .single-photo-box (inclusive)
/////                      ///           let current = img.parentElement;
/////                      ///           while (current && current !== box) {
/////                      ///             if (current.classList.contains('single-photo-box')) {
/////                      ///               current.classList.add('rotate90');
/////                      ///               break;
/////                      ///             }
/////                      ///             if (current.tagName === 'DIV') {
/////                      ///               current.classList.add('rotate90');
/////                      ///             }
/////                      ///             current = current.parentElement;
/////                      ///           }
/////                      ///         });
/////                      ///       });
/////        
///// 
///// 
/////       	               });
///// 	        }
/////               });

	//    await waitForPhotoBoxes('tab2-scroller', 'bpost').then(boxes => {
        //     console.log(`${boxes.length} photo box(es) ready`);
        //     if(boxes.length > 0){
	//          boxes.forEach((box) => {
   	//             console.log("TAB2 BOX LOOP ~~~~~~~~~~~~~~~~~~~~~", box);


	//  	   let container = null;
        //             let imgContainer = null;
        //             let img = null;
       
        //             console.log("----------------------------------THIS BOX ---------------------------------------------------");
        //             console.log(box);
       
        //             targets.forEach(cls => {
        //                  box.querySelectorAll(`img.${cls}`).forEach(img => {
        //                    // Rotate the image
        //                    img.classList.add('rotate90');
        //                
        //                    // Traverse up through div parents until .single-photo-box (inclusive)
        //                    let current = img.parentElement;
        //                    while (current && current !== box) {
        //                      if (current.classList.contains('single-photo-box')) {
        //                        current.classList.add('rotate90');
        //                        break;
        //                      }
        //                      if (current.tagName === 'DIV') {
        //                        current.classList.add('rotate90');
        //                      }
        //                      current = current.parentElement;
        //                    }
        //                  });
        //                });
       
       

	//  	   //rotateDivs(box);
      	//  	});
	//     }
        //   });



         /// const interactable = interact(draggableObj).draggable({}).resizable({});

         /// window.addEventListener('resize', (e) => onWindowResize(e, interactable));


          ///draggableObj.on('tap', function (event) {
          ///  draggableObj.reflow({ name: 'drag', axis: 'xy' })
          ///})
          
          /////   resizableContainer.resizable({
          /////     edges: { bottom: true, right: true },
          /////     modifiers: [
          /////       interact.modifiers.restrictEdges({
          /////         outer: 'html',
          /////       }),
          /////       interact.modifiers.restrictEdges({
          /////         min: { width: 200, height: 200 }
          /////       })
          /////     ],
          /////     listeners: {
          /////       move: function (event) {
          /////         let { x, y } = event.target.dataset
          /////   
          /////         x = (parseFloat(x) || 0) + event.deltaRect.left
          /////         y = (parseFloat(y) || 0) + event.deltaRect.top
          /////   
          /////         Object.assign(event.target.style, {
          /////           width: `${event.rect.width}px`,
          /////           height: `${event.rect.height}px`,
          /////           transform: `translate(${x}px, ${y}px)`
          /////         })
          /////   
          /////         Object.assign(event.target.dataset, { x, y })
          /////       }
          /////     }
          /////   })
          /////   
          /////   draggableObj.draggable({
          /////     inertia: true,
          /////     modifiers: [
          /////       interact.modifiers.restrictRect({
          /////         restriction: document.querySelector('.phototab-box'),
          /////         endOnly: true,
          /////       })
          /////     ],
          /////     listeners: {
          /////       move (event) {
          /////         const x = (parseFloat(event.target.dataset.x) || 0) + event.dx
          /////         const y = (parseFloat(event.target.dataset.y) || 0) + event.dy
          /////   
          /////         event.target.style.transform =
          /////           `translate(${x}px, ${y}px)`
          /////         Object.assign(event.target.dataset, { x, y })
          /////       },
          /////     }
          /////   })










    } catch (err) {
	 console.error('error in app.mjs', err); 
    }
});
