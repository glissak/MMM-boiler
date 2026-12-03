/* Magic Mirror
 * Module: Pi-Hole Stats
 *
 * By Gal Lissak
 * MIT Licensed.
 */

Module.register("MMM-boiler", {

    // Default module config.
    defaults: {
        updateInterval:  30 * 60 * 1000, // every thirty minutes
        animationSpeed: 1000,
        retryDelay: 2500,
        initialLoadDelay: 1000,
        modulesHidden: false, // don't change
    },

    // Define required scripts.
    getScrips: function() {
        return ["moment.js"];
    },

    // Define start sequence.
    start: function() {
        Log.info("Starting module: " + this.name);

        this.items = [];
        this.BoilerData = {};
        this.loaded = false;
        this.scheduleUpdate(this.config.initialLoadDelay);
    },

    getDom: function () {
    	var wrapper = document.createElement("div");

    	if (!this.loaded) {
    		wrapper.innerHTML = this.translate("LOADING");
    		wrapper.className = "dimmed light";
    		return wrapper;
    	}

    	wrapper.style.fontSize = "18px";
    	wrapper.style.lineHeight = "20px";
    	wrapper.style.direction = "rtl";

    	var HTML	= "<span style=\"font-size: 40px; float: right; padding: 0 0 8px 8px;\" class=\"fa fa-fw fa-bath\"></span>"
    				+ "<div style=\"font-size: 30px; padding-top: 10px;\">";

		if (this.BoilerData.Boiler.status)
			HTML += "<b style=\"color:#008800;\">מופעל</b> <span class=\"bright light\" style=\"font-size: 25px;\">" + this.FormatTimer(this.BoilerData.Boiler.timer) + "</span>";
		else
			HTML += "כבוי";

			
		HTML += "<b style=\"float:left;\">" + this.BoilerData.Boiler.BoilerTemp + "°C</b>";

		HTML += "</div> ";

		HTML += this.drawBoilerGraph(this.BoilerData.Boiler.log);

    	for (var i=0; i<this.BoilerData.Boiler.schedular.length; i++) {
    		HTML	+= "<div style=\"padding-top:15px; clear: both;\">"
    				+  "<span style=\"font-size: 18px; float: right; padding: 0 0 8px 8px;\" class=\"fa fa-fw fa-history\"></span>"
    				+  "<b class=\"bright\">" + this.BoilerData.Boiler.schedular[i].start + " - " + this.BoilerData.Boiler.schedular[i].stop + "</b> ("
    				+  "משך: " + this.BoilerData.Boiler.schedular[i].duration + ")<br />"
    				+  "מתחיל בעוד: " + this.BoilerData.Boiler.schedular[i].starting + "</div>";
    	}

    	wrapper.innerHTML = HTML;

    	return wrapper;
    },


    drawBoilerGraph: function(log) {
    	var html = "<div id=\"graph\" style=\"border: 1px solid white; border-radius:3px; height: 30px; width: 100%; padding: 1px; display: inline-block; direction: ltr;\">";

		var now = lastDate = new Date();
		var lastOperation = "";
		var sum = [];

		for (var i=log.length-1; i>=0; i--) {
			var currentDate = new Date(log[i].TimeStamp.replace("Z", "+02:00"));
			var diff = (lastDate - currentDate);

			if (now - currentDate > (1000*60*60*5))
				break;

			lastOperation = log[i].Operation;

			sum[sum.length] = log[i].Operation + Math.ceil(diff / 60000);

			lastDate = currentDate;
		}

		sum[sum.length] = ((lastOperation == "F") ? "O" : "F") + Math.ceil((lastDate-(now-(1000*60*60*5))) / 60000);

		var widthAll = 0;
		for (var i=0; i<sum.length; i++) {
			var color = (sum[i].charAt(0) == "O") ? "green; height:30px;" : "black; height:30px;";
			var size = sum[i].substring(1) - 0;
			var width = size * 0.33;
			width = (width < 1) ? 1 : width;
			widthAll += width;

			if (i == sum.length - 1)
				width = 100-widthAll+width;

			html += "<div class=\"graph " + color + "\" style=\"display:inline-block; width:" + width + "%; background-color:" + color + ";\" title=\"" + color + ";" + size + "\"></div>";
		}

		return html + "</div>";
	},

    FormatTimer: function (TotalSeconds) {
		var h = Math.floor(TotalSeconds / 3600);
		var m = Math.floor((TotalSeconds - (h * 3600)) / 60);
		var s = TotalSeconds - (h * 3600) - (m * 60);

		if (h < 10) h = "0" + h;
		if (m < 10) m = "0" + m;
		if (s < 10) s = "0" + s;

		return h + ":" + m + ":" + s;
	},

    updateData: function () {
    	var self = this;
    	var retry = true;

    	var dataRequest = new XMLHttpRequest();
    	dataRequest.open("GET", this.config.url, true);
    	dataRequest.onreadystatechange = function () {
    		if (this.readyState === 4) {
    			if (this.status === 200) {
    				self.processData(JSON.parse(this.response));
                }
                else if (this.status === 0) {
//                  self.processData(JSON.parse(this.response));
                }
                else {
    				Log.error(self.name + ": Could not load Boiler Data.");
    			}

    			if (retry) {
    				self.scheduleUpdate((self.loaded) ? -1 : self.config.retryDelay);
    			}
    		}
    	};
    	dataRequest.send();
    },

    scheduleUpdate: function(delay) {
        var nextLoad = this.config.updateInterval;
        if (typeof delay !== "undefined" && delay >= 0) {
            nextLoad = delay;
        }

        var self = this
        setTimeout(function() {
        	self.updateData();
        }, nextLoad);
    },

    processData: function (data) {
//    	if (!data) {
    		// Did not receive usable new data.
//    		return;
//    	}

    	this.BoilerData = data;

    	this.loaded = true;
    	this.updateDom(this.config.animationSpeed);
    },
})
