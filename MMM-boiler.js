/* Magic Mirror
 * Module: MMM-boiler
 *
 * By Gal Lissak
 * MIT Licensed.
 */

Module.register("MMM-boiler", {

    // Default module config.
    defaults: {
        updateInterval:  30 * 60 * 1000, // time between requests while the boiler is on
        animationSpeed: 1000,
        retryDelay: 2500,
        initialLoadDelay: 1000,
        idleInterval: 10 * 1000 // time between requests while the boiler is off (never shorter than updateInterval)
    },

    // Define start sequence.
    start: function() {
        Log.info("Starting module: " + this.name);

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

		var now = new Date(), lastDate = now;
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

    	var dataRequest = new XMLHttpRequest();
    	dataRequest.open("GET", this.config.url, true);
    	dataRequest.timeout = 10 * 1000;
    	dataRequest.onreadystatechange = function () {
    		if (this.readyState !== 4)
    			return;

    		if (this.status === 200) {
    			try {
    				self.processData(this.responseText);
    			}
    			catch (err) {
    				Log.error(self.name + ": bad Boiler Data: " + err.message);
    			}
    		}
    		else if (this.status !== 0) {
    			Log.error(self.name + ": Could not load Boiler Data.");
    		}

    		self.scheduleUpdate(self.nextDelay());
    	};
    	dataRequest.send();
    },

    // While the boiler is on, the timer moves every updateInterval; while it is off there is little to see
    nextDelay: function () {
    	if (!this.loaded)
    		return this.config.retryDelay;

    	return this.BoilerData.Boiler.status ? this.config.updateInterval : Math.max(this.config.updateInterval, this.config.idleInterval);
    },

    // Only one request timer is ever pending: a new one replaces the previous one
    scheduleUpdate: function (delay) {
        var self = this;

        clearTimeout(this.updateTimer);
        this.updateTimer = setTimeout(function () {
        	self.updateData();
        }, delay);
    },

    processData: function (text) {
    	var now = Date.now();

    	// Same answer as last time: nothing to redraw. The graph is on a time axis, so it is still redrawn once a minute.
    	if (text === this.lastText && now - this.lastRender < 60 * 1000)
    		return;

    	this.BoilerData = JSON.parse(text);
    	this.lastText = text;
    	this.lastRender = now;
    	this.loaded = true;
    	this.updateDom(this.config.animationSpeed);
    }
})
