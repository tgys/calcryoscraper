
const domainName = "https://api.tesko.io";
//https://link.storjshare.io/raw
const domainHost = "https://cdn.tesko.io/images"

window.addEventListener("error", e => {
	console.error("GLOBAL ERROR:", e.message);
	console.error("SOURCE:", e.filename, e.lineno, e.colno);
	console.error("GLOBAL ERROR:", e.error?.stack);
});


window.addEventListener("unhandledrejection", e => {
	console.error("PROMISE ERROR:", e.reason);
	console.error("STACK:", e.reason?.stack);
});



function getGlobalVariableNames() {
  return Object.getOwnPropertyNames(window);
}

// Capture the global scope before importing the module

const beforeImport = getGlobalVariableNames();

// Dynamically import the JavaScript file
const importScript = async (scriptPath) => {
  const script = document.createElement('script');
  script.type = 'module';
  script.src = scriptPath;
  document.head.appendChild(script);

  return new Promise((resolve, reject) => {
    script.onload = () => {
      // Capture the global scope after importing the module
      const afterImport = getGlobalVariableNames();

      // Find new variables introduced by the import
      const newVariables = afterImport.filter(name => !beforeImport.includes(name));
      resolve(newVariables);
    };
    script.onerror = reject;
  });
};


async function fetchJsonDataAndSaveToVector(url) {
  try {

    const response = await fetch(url);

    if (!response.ok) {
      console.log("response not ok 1");
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const jsonArray = await response.json();

    const vectorOfPairs = jsonArray.map(pair => {
      return { title: pair["title"], html: pair["html"] };
    });

    return vectorOfPairs;
  } catch (error) {
    console.error('There was a problem fetching the JSON data:', error);
  }
}
   
   

async function setFavicon(url) {
  // clear old icons
  document
    .querySelectorAll('link[rel*="icon"]')
    .forEach(el => el.parentNode.removeChild(el));

  // create the new <link>
  const link = document.createElement('link');
  link.rel  = 'icon';
  link.href = url;
  document.head.appendChild(link);
}


   
   
function initMap() {
  const map = new google.maps.Map(document.getElementById("map"), {
    center: { lat: -33.8688, lng: 151.2195 },
    zoom: 13,
  });
  const input = document.getElementById("pac-input");

  const autocomplete = new google.maps.places.Autocomplete(input, {
    fields: ["place_id", "geometry", "name", "formatted_address"],
  });

  autocomplete.bindTo("bounds", map);
  map.controls[google.maps.ControlPosition.TOP_LEFT].push(input);

  const infowindow = new google.maps.InfoWindow();
  const infowindowContent = document.getElementById("infowindow-content");

  infowindow.setContent(infowindowContent);

  const geocoder = new google.maps.Geocoder();
  const marker = new google.maps.Marker({ map: map });

  marker.addListener("click", () => {
    infowindow.open(map, marker);
  });
  autocomplete.addListener("place_changed", () => {
    infowindow.close();

    const place = autocomplete.getPlace();

    if (!place.place_id) {
      return;
    }

    geocoder
      .geocode({ placeId: place.place_id })
      .then(({ results }) => {
        map.setZoom(11);
        map.setCenter(results[0].geometry.location);

        marker.setPlace({
          placeId: place.place_id,
          location: results[0].geometry.location,
        });
        marker.setVisible(true);
        infowindowContent.children["place-name"].textContent = place.name;
        infowindowContent.children["place-id"].textContent = place.place_id;
        infowindowContent.children["place-address"].textContent =
          results[0].formatted_address;
        infowindow.open(map, marker);
      })
      .catch((e) => window.alert("Geocoder failed due to: " + e));
  });
};



var myline = document.getElementById("myline");
var length = myline.getTotalLength();
console.log("path svg totallength() : ");
console.log(length);
myline.style.strokeDasharray = length;
myline.style.strokeDashoffset = length;
   
   
function getScrollPerc() {

  var element = document.getElementById("tab1");

  var scrollTop = element.scrollTop;
  var scrollHeight = element.scrollHeight;
  var clientHeight = element.clientHeight;

  var scrollPercentage = (scrollTop / (scrollHeight - clientHeight));

  var draw = length * scrollPercentage;

  myline.style.strokeDashoffset = draw;

}


function scrollFunction() {

  var mybutton = document.getElementById("tab1");

  if (document.body.scrollTop > 20 || document.documentElement.scrollTop > 20) {
    mybutton.style.display = "block";
  } else {
    mybutton.style.display = "none";
  }
}


var toType = function(obj) {
  return ({}).toString.call(obj).match(/\s([a-zA-Z]+)/)[1].toLowerCase()
}

async function fetchRepositories(usrname) {

       const url = `${domainName}/getRepos`;
   
       await fetch(url, {
               method: 'POST',
   	    //mode: "no-cors",
               headers: { 
                   'Content-Type': 'application/json' 
               },
   	    body: JSON.stringify({ username: usrname })
           }).then(response => response.json())
	     .then(data => {

              const repoDiv = document.getElementById("repo-box-wrapper");

	      console.log("DATA")
 	      console.log(data)

   
              var gutterHTML = `<div class='gutter-sizer' ></div>`;
   	      repoDiv.insertAdjacentHTML("afterbegin", gutterHTML);
   
              const numElements = data.length;

	       console.log("DATA LENGTH")
 	      console.log(numElements)

	       console.log("TO TYPE" )
               toType(data)
   	      var loadedElems = 0;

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
                   </div>
                 `;
   	   
   	      repoDiv.insertAdjacentHTML("afterbegin", repoHTML);
   
   	      loadedElems++;
   
   	      });   


	      if (loadedElems == numElements) {
   	          window.reposloaded = true;
   
                    var iso;
   	             
   	            var msnry = new Masonry( '#repo-box-wrapper', {
                            itemSelector: '.repo-box',
                            columnWidth: '.repo-box',
                            percentPosition: true,
   	              gutter: '.gutter-sizer',
                            initLayout: false
                          });
                          
                          msnry.on( 'layoutComplete', function( items ) {
   	              console.log( 'LAYOUTCOMPLETE' );
                            console.log( items.length );
                          });
                          
                          msnry.layout();
   
                          //const sbar = new SimpleBar(document.getElementById('repos'), { autoHide: false });
   
                          window.repoBar.recalculate(); 
     
                console.log("FETCH REPOS"); 
                console.log("\n\n"); 
                console.log(data); 
                console.log("\n\n"); 

	      }


	   })
           .catch(error => console.log("There was an error fetching the data: \n", error));
  } 
  
  
document.getElementById("tab1").onclick = function() {

  scrollTo(0, 13000); 
  //getScrollPerc(divname);
}

function scrollTo(element, duration) {
  var e = document.documentElement;
  if (e.scrollTop === 0) {
    var t = e.scrollTop;
    ++e.scrollTop;
    e = t + 1 === e.scrollTop-- ? e : document.body;
  }
  scrollToC(e, e.scrollTop, element, duration);
}

// Element to move, element or px from, element or px to, time in ms to animate
function scrollToC(element, from, to, duration) {
  if (duration <= 0) return;
  if (typeof from === "object") from = from.offsetTop;
  if (typeof to === "object") to = to.offsetTop;

  scrollToX(element, from, to, 0, 1 / duration, 20, easeOutCuaic);
}

function scrollToX(element, xFrom, xTo, t01, speed, step, motion) {
  if (t01 < 0 || t01 > 1 || speed <= 0) {
    element.scrollTop = xTo;
    return;
  }
  element.scrollTop = xFrom - (xFrom - xTo) * motion(t01);
  t01 += speed * step;
  setTimeout(function() {
    scrollToX(element, xFrom, xTo, t01, speed, step, motion);
  }, step);
}

function easeOutCuaic(t) {
  t--;
  return t * t * t + 1;
}

window.addEventListener("DOMContentLoaded", function(){

    //${domainName}/images
	
    setFavicon(`${domainHost}/favicon.ico`);
    console.log('CALLED SETFAVICON');

    document.getElementById("tab1").style.visibility = "visible";

    document.querySelectorAll('.tab1_post').forEach(function(button) {
	   button.style.visibility = "visible"; 
    });

    window.dispatchEvent(new Event('resize'));

});

   
// Unregister any existing service workers to prevent CORS issues
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.getRegistrations().then(registrations => {
            registrations.forEach(registration => {
                registration.unregister().then(() => {
                    console.log('ServiceWorker unregistered:', registration.scope);
                });
            });
        });
    });
};


window.addEventListener('resize', function(event){
    var t1_post3 = document.getElementById("t1_post3");
    var mv2 = document.body.offsetWidth * 0.03;

    var t1_post2 = document.getElementById("t1_post2");
    var mv2 = document.body.offsetWidth * 0.15;
});


function getScrollPercentage(element) {
  const scrollTop = element.scrollTop;
  const scrollHeight = element.scrollHeight - element.clientHeight;
  const scrollPercentage = (scrollTop / scrollHeight) * 100;

  return scrollPercentage;
}

function mapScrollToChild(parentDiv, scrollPercentage) {
  // Get the total height of the parent div
  const parentHeight = parentDiv.scrollHeight;

  var absoluteScrollPosition = (scrollPercentage / 100) * parentHeight;

  var firstChild = parentDiv.children[0];

  absoluteScrollPosition += firstChild.offsetTop;

  const childDivs = parentDiv.querySelectorAll('.bpost');

  let targetChild = null;

  for (const child of childDivs) {
    // Get the bounds of each child div
    const childTop = child.offsetTop; // Distance from the top of the parent
    const childBottom = childTop + child.clientHeight; // Bottom position of the child

    if (absoluteScrollPosition >= childTop && absoluteScrollPosition <= childBottom) {
      targetChild = child; // The current child div contains the scroll position
      break; // No need to check further
    }
  }

  return targetChild; // Return the target child div
}






async function fetchAndDisplayPosts(pageNum) {
  // Define the URL with the specified page number

  const url = `${domainName}/readPosts/${pageNum}`;

  try {
    // Make the GET request to the server
    const response = await fetch(url, {
      method: 'GET', // GET method for fetching data
    });

    console.log("fetchAndDisplayPosts called");

    // Check if the request was successful
    if (response.ok) {
      // Parse the response as JSON
      const data = await response.json(); // This should return an array of posts

      console.log("fetchAndDisplayPosts response ok");

      const wrapperDiv = document.getElementById("tab2-scroller");

      const pageIndex = document.getElementById("pageIndexInner");

      wrapperDiv.innerHTML = '';

      pageIndex.innerHTML = '';

      var lDate = new Date('2015-01-01');

      // Iterate through each post in the fetched data
      data.forEach((post) => {
        // Create a new div with the class 'bpost'


      const pageOrigin = window.location.origin;   




      /// const fileUrlRE = /https?:\/\/[^\s)]+?\.(?:png|jpe?g|gif|webp|pdf|mp4|mov|zip)/ig;

      /// // Collect every match (or just grab the first if you only need one):
      /// const matches = post.post.match(fileUrlRE);

      /// if (matches) {
      ///   matches.forEach(u => console.log(`>>>> file‑url found in "${post.title}": ${u}`))
      ///   console.log(`origin (this page)        : ${pageOrigin}`)
      /// };




        var postDiv = `<div class='bpost' id='${post.title}_${post.date}'>
          <div class='post-header'><h2>${post.title}</h2><b>:</b>
          <p>${post.date}</p></div>
          <p>${post.post}</p>
          </div>
        `;

        console.log(`post found ${post.title}`);

        var postLink = `<li class="post-row-href" id="href-${post.title}_${post.date}">
             <p>${post.date} : ${post.title}</p>
           </li>`;

        var postSep = `<div class='post-divider' id='post-divider'>
          <div class='post-header'></div>
        `;

	wrapperDiv.insertAdjacentHTML("afterbegin", postDiv);
        wrapperDiv.insertAdjacentHTML("afterbegin", postSep);

	pageIndex.insertAdjacentHTML("afterbegin", postLink);

        const lDiv = document.getElementById(`href-${post.title}_${post.date}`);

	console.log("lDIV found: ", lDiv);

        lDiv.addEventListener('click', function(e) {
            document.getElementById(`${post.title}_${post.date}`).scrollIntoView({ behavior: "smooth", block: "start", inline: "nearest" });
	    lDiv.classList.add("clicked"); 
        });

	const d1 = new Date(post.date);

        if (d1 > lDate) {
           lDate = d1;
	   window.lastDiv = lDiv;
        }
      });

      document.querySelectorAll('code').forEach(function(div) {
          var wrapper = document.createElement('div');
          wrapper.className = 'single-photo-box';
          div.parentNode.insertBefore(wrapper, div);
          wrapper.appendChild(div);
      });

      console.log('Posts added to the wrapper div.');

      //const tab2 = document.queryselector('#tab2'); // get the parent div element

      const alltabs = document.getElementsByClassName(".tabHdr");

      console.log(alltabs);
     
      //alltabs.forEach(function(alltabs){

     
      var currentLinkId = '';

      tab2.addEventListener('scroll', function(e) {

         const scrollPercentage = getScrollPercentage(tab2); // Get the current scroll percentage
         //console.log("SCROLL PERCENTAGE");
         //console.log(scrollPercentage);

         const parentDiv = document.querySelector('.tab2-scroller'); // Get the parent div element
          
         correspondingChild = mapScrollToChild(parentDiv, scrollPercentage);
         
         if (correspondingChild) {
           //console.log('Corresponding child div:', correspondingChild.id); // Log the ID of the corresponding child

           if(correspondingChild.id != currentLinkId){
		currentLinkId = correspondingChild.id;

		const linkDiv = document.getElementById(`href-${correspondingChild.id}`);
	        //console.log("linkDiv : ");
                //console.log(linkDiv);

                const linkDivs = document.querySelectorAll(".post-row-href");
                
                linkDivs.forEach((userItem) => {
                   userItem.classList.remove('selected');
                });

                linkDiv.classList.add('selected');
           }

         } else {
           console.log('No child div found for the given scroll position');
         }
        
      });

      


    } else {
      console.error(`Error: ${response.status} - ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error fetching data:', error);
  }
}


function transform2DArrayTo1D(array2D) {
  return Object.entries(array2D).map(([key, value]) => {
    return { [key]: value.length*10 };
  });
}


function remToPixels(rem) {

    const computedStyle = getComputedStyle(document.documentElement);
    
    const fontSize = parseFloat(computedStyle.fontSize);
    
    return fontSize * rem;
}

function drawHeatMap(theData){

     console.log("drawing heatmap");
     console.log("theData");


     var width = 960;
     var height = 136;

     const emValue = 0.8;
     const pixels = remToPixels(emValue);

     console.log("pixels : ");

     console.log(pixels);

     var cellSize = pixels; // cell size
     var legendElementWidth = Math.round(cellSize * 4);
     var legendSvgHeight = 43;
     var colors = ["#86B57B", "#79BD68", "#6DC857", "#52D132", "#31F700", "#21A700"];

     var months = ["January", "Feburary", "March", "April", "June", "July", "August", "September", "October", "November", "December"];
     
     var timeWeek = d3.utcSunday;
     var timeMonth = d3.utcMonth;
     var format = d3.timeFormat("%Y-%m-%d");
     var parseDate = d3.timeParse("%Y-%m-%d");


    for (var key in theData) {
        if (theData.hasOwnProperty(key)) {  // Check if the key is actually part of the object
            theData[key] *= 100;  // Multiply the value by 100
        }
    }
     
     console.log("\n\nTHIS DATA:");
     console.log(theData);
     
     console.log("min=", d3.min(Object.values(theData)));
     var colorScale = d3.scaleQuantize()
         .domain([d3.min(Object.values(theData)), d3.max(Object.values(theData))])
         .range(colors);
     
     var svg = d3.select("#cal-heatmap").selectAll("svg")
         .data(d3.range(2022, 2024))
         .enter().append("svg")
         .attr("width", width)
         .attr("height", height)
         .append("g")
         .attr("transform", "translate(" + ((width - cellSize * 63) / 2) + "," + (height - cellSize * 7 - 1) + ")");
     
     svg.append("text")
         .attr("transform", "translate(-6," + cellSize * 3.5 + ")rotate(-90)")
         .style("text-anchor", "middle")
         .text(function(d) { return d; });
     
     var rect = svg.selectAll(".day")
         .data(function(d) { return d3.timeDays(new Date(d, 0, 1), new Date(d + 1, 0, 1)); })
         .enter().append("rect")
         .attr("class", "day")
         .attr("width", cellSize)
         .attr("height", cellSize)
         .attr("x", function(d) { return timeWeek.count(d3.timeYear(d), d) * cellSize; })
         .attr("y", function(d) { return d.getUTCDay() * cellSize; })
         .datum(format);

     
     rect.append("title")
         .text(function(d) { return d; });
     
     svg.selectAll(".month")
         .data(function(d) { return d3.timeMonths(new Date(d, 0, 1), new Date(d + 1, 0, 1)); })
         .enter().append("path")
         .attr("class", "month")
         .attr("d", monthPath);

          
     rect.filter(function(d) { return d in theData; })
         .style("fill", function(d) { return colorScale(theData[d]); })
	 .style("opacity", 0.8)
         .select("title")
         .text(function(d) { return d + ": " + theData[d]; });
     
     var legendSvg = d3.select("body").append("svg")
         .attr("width", width)
         .attr("height", legendSvgHeight)
         .append("g")
         .attr("transform", "translate(" + ((width - cellSize * 53) / 2) + "," + (height - cellSize * 7 - 1) + ")");
     
     var legend = legendSvg.selectAll(".legend")
                   .data(colors.map(function(color) { return colorScale.invertExtent(color)[0]; }))
                   .enter().append("g")
                   .attr("class", "legend");
     
     legend.append("rect")
         .attr("x", function(d, i) { return legendElementWidth * i; })
         .attr("y", 0)
         .attr("width", legendElementWidth)
         .attr("height", cellSize * 2)
         .style("fill", function(d, i) { return colors[i]; });
     
     legend.append("text")
         .attr("class", "mono")
         .text(function(d) { return "≥" + Math.round(d); })
         .attr("x", function(d, i) { return legendElementWidth * i; })
         .attr("y", cellSize + 1);
     
     function monthPath(t0) {
       var t1 = new Date(t0.getUTCFullYear(), t0.getUTCMonth() + 1, 0),
           d0 = t0.getUTCDay(), 
           w0 = timeWeek.count(d3.timeYear(t0), t0),
           d1 = t1.getUTCDay(), 
           w1 = timeWeek.count(d3.timeYear(t1), t1);

	   
       return "M" + (w0 + 1) * cellSize + "," + d0 * cellSize
           + "H" + w0 * cellSize + "V" + 7 * cellSize
           + "H" + w1 * cellSize + "V" + (d1 + 1) * cellSize
           + "H" + (w1 + 1) * cellSize + "V" + 0
           + "H" + (w0 + 1) * cellSize + "Z";
     }
}




async function fetchCommits(startDate, endDate) {

    const start = startDate.toISOString().split('T')[0]; 
    const end = endDate.toISOString().split('T')[0]; 

    const payload = {
        start: start,
        end: end
    };

    try { 
        const response = await fetch(`${domainName}/getCommits`, {
            method: 'POST',
	    //mode: "no-cors",
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

	if (!response.ok){

	    console.log("response not ok 2");
	};

        if (response.ok) {
            const data = await response.text();
            console.log(`Commits from ${start} to ${end}: \n\n ${data} \n\n`);

            const result = JSON.parse(data);

            const items = result.items;

            const dates = {};

	    const commitDivLeft = document.getElementById("recentCommits-left");

	    const commitDivRight = document.getElementById("recentCommits-right");

	    var idx = 0;
	
            items.forEach(commit => {

              const repoName = commit.url.split('/')[5];
              
              const commitDate = commit.commit.author.date;

              
              const shortCommitId = commit.sha.substring(0, 7);

              if (dates[commitDate]) {
                  dates[commitDate] += 100;
              } else {
                  dates[commitDate] = 100;
              }

	      const shortCommitDate = commitDate.substring(0, 10);
              
              console.log(`Repository: ${repoName}`);
              console.log(`Date: ${shortCommitDate}`);
              console.log(`Short Commit ID: ${shortCommitId}`);

              let commitHTML = `<li class="commit-row" id="row-${shortCommitId}">
                                   <span class="commit-name-date">
				   <span class="details">${repoName}</span>
				   <span class="details">${shortCommitDate}</span>
				   </span>
                                   <span class="commitId">
                                      ${shortCommitId}
                                   </span>
                                 </li>
			    `;

	      if(idx < 9){
 		commitDivLeft.insertAdjacentHTML("afterbegin", commitHTML);
	      }
	      else if(idx < 18){
	        commitDivRight.insertAdjacentHTML("afterbegin", commitHTML);
	      }

	      idx++;

            });

	    drawHeatMap(dates);
		
        } else {
            console.error(`Failed to fetch commits, status code: ${response.status}`);
        }
    } catch (error) {
	console.log(error);
    }
}

const imgExists = async url => {
  try {
    // HEAD is cheap: no body download
    const res = await fetch(url, { method: 'HEAD' });
    return res.ok;                     // true if 2xx
  } catch (_) {
    return false;                      // network / CORS error
  }
}


async function fetchPhotoDirs(baseUrl = `${domainName}`) {
    const res = await fetch(`${baseUrl}/getPhotoDir`, {
      method: "GET",
      headers: { "Accept": "application/json" }
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} – ${res.statusText}`);
    }

    const data = await res.json();

    console.log(`RESPONSE FROM FETCHPHOTODIRS .......................................`);
    console.log(data);


    // Pretty-print the result
    console.log("Photo directory contents:");
    console.log("data entries: ", Object.entries(data));


    const largeImgBox = document.getElementById("large-image-box");

    for (const [folder, images] of Object.entries(data)) {
      console.log(`images folder: • ${folder}:`);

      const boxx      = document.createElement('div');
      boxx.className  = `mult-photo-box phototab-container photo-box-${folder}`;
      boxx.id = `photo-box-${folder}`;


      const boxHeader      = document.createElement('div');
      boxHeader.className  = `header-photo-box text-photo-box-${folder}`;
      
      const p        = document.createElement('p');
      const ptext  = `Album::   <span style="color:#ad9ae6;">${folder} </span>`;

      p.insertAdjacentHTML("afterbegin", ptext);

      
      boxHeader.append(p);

      largeImgBox.prepend(boxx);
      largeImgBox.prepend(boxHeader);

      images.forEach(img => { 
	      console.log(`   – ${img}`);

	      const url = `${domainHost}/${folder}/${img}`

              if ((imgExists(url))) {
                console.warn(`IMAGE EXISTS → ${url}`);
              }

	      const matches = largeImgBox.querySelectorAll(`.photo-box-${folder}`);

	      const lastBox = matches.length ? matches[matches.length - 1] : null;

	      const imgStr = img.replace(/\.[^/.]+$/, '');
	      const imgExt = img.match(/\.[^/.]+$/)?.[0] || '';
	      const smallUrl = `${domainHost}/${folder}/${imgStr}_small${imgExt}`;

	      console.log("DOMAIN URL: ", `${domainHost}/${folder}/${img}`);

	      const photoHTML = `

			       <div class="image-expansion-container image-expansion-container-unexpanded">
                               <div class="grid-stack image-outer-container c-${imgStr}">
	                         <div class="grid-stack-item single-photo-box phototab-box">
				    <img
				      id="${img}"
				      class="i-${imgStr} photoImages"
				      src="${domainHost}/${folder}/${img}"
				      srcset="${smallUrl} 800w, ${domainHost}/${folder}/${img} 1550w"
				      sizes="(max-width: 800px) 100vw, 1550px"
				      width="1550"
				      height="1400"
				      loading="lazy"
				      decoding="async"
				      onload="this.style.visibility='visible';"
				      onerror="this.onerror=null;this.style.visibility='hidden';"
				      style="background-color: transparent; background-repeat: no-repeat; background-size: cover;"
				    >

				</div>
			        </div>
                              </div>
	                      `;

              const frag = document.createRange().createContextualFragment(photoHTML);
              if (lastBox) lastBox.prepend(frag); 


              /// var elem = document.querySelector(`.photo-box-${folder}`);
              /// var pckry = new Packery( elem, {
              ///   itemSelector: '.phototab-box',
	      ///   gutter: '.gutter-sizer',
              /// });

      });

      console.log(`folder processed`);

    }

    return data;
};




window.addEventListener("DOMContentLoaded", async function(){


    if (document.title != "tesko") {
        document.title = "tesko";
    }
    document.querySelector('meta[name="description"]').setAttribute("content", "tesko");

    var tab1 = document.getElementById("tab1");
    var myline_d = document.getElementById("myline_d");
    var draw_d = length * 100;
    myline_d.style.strokeDashoffset = draw_d;

     let scrollSpeed = 0.8;
     
     tab1.addEventListener('scroll', function(event) {
       event.preventDefault();
     
       let delta = event.deltaY;
       let scrollPosition = tab1.scrollY + (delta * scrollSpeed);
     
       tab1.scrollTo({
         top: scrollPosition,
         behavior: 'smooth'
       });
     }, { passive: false });

     tab1.addEventListener("scroll", getScrollPerc, false);

     const progressWheel = document.querySelector('.progress-wheel');
     const watermark = document.querySelector('.watermk');

     const body = document.querySelector('body');
     var emailE = 'teiyg.com';
     emailE = ('tgys' + '@' + emailE);
     watermark.innerHTML = '<small> Copyright &copy; <time>2024</time> <A href="mailto:' + emailE + '">' + emailE + '</A> </small>';

     
     const map_pages = new Map();
     
     map_pages.set(1, "testminusone.html");
     map_pages.set(2, "testtitle.html");
     map_pages.set(3, "testtitletwo.html");
     map_pages.set(4, "testzero.html");
     

     history.pushState({tab: 1}, '', '#tab1');

     window.location.href = 'https://blog.tesko.io/#tab1';

     tab1.classList.add('selected');
     var href_prev = tab1;


     const tab2 = document.querySelector('#tab2');

     var tabHdrs = document.querySelectorAll('.tabHdr');

     tabHdrs.forEach(function(tabHdr) {
         tabHdr.addEventListener('click', function() {
             document.querySelectorAll('.selected').forEach(function(selected) {

                 console.log("CURRENT SELECTED TABS");

                 selected.classList.remove('selected');
 		 href_prev = selected.getAttribute("href");
		 console.log(href_prev);
		 if(href_prev){
 		    document.querySelector(href_prev).style.display = 'none';
		 }

             });
             // Toggle 'selected' class for the clicked element
             this.classList.add('selected');
 	     var href_val = this.getAttribute("href");
             document.querySelector(href_val).style.display = 'flex';

         });
     });

     var tab3_button = document.getElementById("tab3_button");
     tab3_button.addEventListener('click', function() {
 	window.dispatchEvent(new Event('resize'));
     });

     var tab2_button = document.getElementById("tab2_button");
     tab2_button.addEventListener('click', function() {

  	if (window.lastDiv && typeof window.lastDiv.click === 'function') {
  	  window.lastDiv.click();
  	} else {
  	  console.warn('window.lastDiv is missing or not clickable');
  	}
     });

     const startDate = new Date('2015-01-01');
     const endDate = new Date();


     //console.log("BEFORE FETCHREPOS");
     //fetchRepositories("tgys");
	
     console.log("\n\n");

     document.title="tesko";

     await fetchCommits(startDate, endDate);

     const urllo = `${domainName}/readPosts`

     const resp = await fetch(urllo, {
         method: 'GET', 
     });
     if (!resp.ok){
	    console.log("response not ok 3");
     };

     if (resp.ok) {
        console.log("readPosts update posts called");
     };

     await fetchAndDisplayPosts(0);


     await fetchPhotoDirs().catch(() => { "failed to fetch photo dirs" });

     console.log("GEOCODE clinics");

     /*const urll = 'https://api.${domainName}/geocodeClinics';
   
     await fetch(urll, {
               
               headers: { 
                   'Content-Type': 'application/json' 
               },
	     ///body: JSON.stringify({ username: usrname })
           }).then(response => response.json())
	     .then(data => {

	      console.log("DATA");
 	      console.log(data);
     };*/

     

});
//tabase, "Failed to connect to driver (SQLDriverConnect failed).")
