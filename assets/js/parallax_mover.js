



const parallaxElements = document.getElementsByClassName("pr-parallax");
const parallaxMouseMediaQuery = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
const parallaxTiltMediaQuery = window.matchMedia("(hover: none) and (pointer: coarse) and (prefers-reduced-motion: no-preference)");

const parallaxMouseFullRange = 0.9;			// Share of the screen width that covers the whole range, so it is reached before the edges
const parallaxTiltFullRange = 30;			// Degrees of tilt that cover the whole range
const parallaxTiltBaselineDrift = 0.005;	// How fast the resting angle follows the way the phone is held, per reading
const parallaxTiltDeadzone = 0.3;			// Degrees of change ignored, so sensor noise doesn't keep the layers shimmering
const parallaxSettleThreshold = 0.0005;		// Offset difference at which the movement snaps to the target and stops

let parallaxOffset = 0;
let parallaxTargetOffset = 0;
let parallaxSmoothingTime = 0;
let parallaxLastFrameTime = null;
let parallaxLastTilt = null;
let parallaxTiltBaseline = null;
let isParallaxFrameRequested = false;




function initializeParallax()
{
	if (parallaxElements.length == 0) return;

	window.addEventListener("mousemove", onParallaxMouseMove, { passive: true });
	parallaxMouseMediaQuery.addEventListener("change", resetParallax);
	parallaxTiltMediaQuery.addEventListener("change", resetParallax);

	if (!parallaxTiltMediaQuery.matches || !("DeviceOrientationEvent" in window)) return;

	startParallaxTilt();
	if (typeof DeviceOrientationEvent.requestPermission == "function")
		document.addEventListener("touchend", requestParallaxTiltPermission, { once: true });	// iOS sends no tilt until allowed and only asks from a tap
}


function resetParallax()
{
	parallaxLastTilt = null;
	parallaxTiltBaseline = null;
	setParallaxOffset(0);
}




function requestParallaxTiltPermission()
{
	if (parallaxTiltBaseline != null) return;	// Tilt already arrives - nothing to ask

	DeviceOrientationEvent.requestPermission()
		.catch(error => console.log("Tilt parallax unavailable: " + error));
}


function startParallaxTilt()
{
	window.addEventListener("deviceorientation", onParallaxDeviceOrientation, { passive: true });
	window.addEventListener("orientationchange", resetParallax);
}




function onParallaxMouseMove(event)
{
	if (!parallaxMouseMediaQuery.matches) return;

	const position = ((event.clientX / window.innerWidth) * 2) - 1;	// [-1, +1] at the edges

	setParallaxOffset(position / parallaxMouseFullRange);
}


function onParallaxDeviceOrientation(event)
{
	if (!parallaxTiltMediaQuery.matches) return;
	if ((event.beta == null) || (event.gamma == null)) return;

	const tilt = getParallaxScreenTilt(event);

	if ((parallaxLastTilt != null) && (Math.abs(tilt - parallaxLastTilt) < parallaxTiltDeadzone)) return;
	parallaxLastTilt = tilt;

	if (parallaxTiltBaseline == null)
		parallaxTiltBaseline = tilt;
	else
		parallaxTiltBaseline += (tilt - parallaxTiltBaseline) * parallaxTiltBaselineDrift;

	setParallaxOffset((tilt - parallaxTiltBaseline) / parallaxTiltFullRange);
}


function getParallaxScreenTilt(event)
{
	const angle = (window.screen.orientation != undefined) ? window.screen.orientation.angle : (window.orientation || 0);

	switch ((angle + 360) % 360) {
		case 90:
			return event.beta;
		case 180:
			return -event.gamma;
		case 270:
			return -event.beta;
		default:
			return event.gamma;	// Positive when the right side of the screen goes down
	}
}




function setParallaxOffset(offset)
{
	parallaxTargetOffset = Math.min(Math.max(offset, -1), 1);
	if (isParallaxFrameRequested) return;

	isParallaxFrameRequested = true;
	parallaxLastFrameTime = null;
	parallaxSmoothingTime = getParallaxSmoothingTime();
	window.requestAnimationFrame(updateParallaxOffset);
}


function getParallaxSmoothingTime()
{
	const smoothing = getComputedStyle(parallaxElements[0]).getPropertyValue("--big-iceberg-parallax--smoothing").trim();
	const seconds = smoothing.endsWith("ms") ? (parseFloat(smoothing) / 1000) : parseFloat(smoothing);

	return (isNaN(seconds) ? 0 : seconds);
}


function updateParallaxOffset(time)
{
	const deltaTime = (parallaxLastFrameTime == null) ? 0 : ((time - parallaxLastFrameTime) / 1000);
	const difference = parallaxTargetOffset - parallaxOffset;

	parallaxLastFrameTime = time;
	if ((parallaxSmoothingTime <= 0) || (Math.abs(difference) < parallaxSettleThreshold))
		parallaxOffset = parallaxTargetOffset;
	else
		parallaxOffset += difference * (1 - Math.exp((-4 * deltaTime) / parallaxSmoothingTime));

	for (let element of parallaxElements) {
		element.classList.add("active");
		element.style.setProperty("--parallax--offset", parallaxOffset.toFixed(4));
	}

	isParallaxFrameRequested = (parallaxOffset != parallaxTargetOffset);
	if (isParallaxFrameRequested)
		window.requestAnimationFrame(updateParallaxOffset);
}




/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⢀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⠙⢶⣄⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⢰⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⠈⢻⣿⣶⣤⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⢸⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⢀⡀⡀⡀⡀⡀⡀⡀⡀⡀⠈⣿⣿⣿⣿⣷⣦⣀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⢀⣀⣀⣀⣀⣐⣾⣴⣀⣀⣀⣀⣀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⠙⢶⣄⡀⡀⡀⡀⡀⡀⡀⠐⢭⣝⡛⠿⣿⣿⣿⣦⣄⠠⣀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⠐⢻⠙⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⢻⣿⣷⣦⣀⡀⡀⡀⡀⡀⠹⣿⣿⣶⣮⣝⣻⠿⣷⣄⠩⣳⢦⣄⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⢸⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⠈⢍⣛⠿⢿⣿⣦⣄⡀⡀⡀⢻⣿⣿⣿⣿⣿⣿⣶⣯⣆⡈⠳⣮⣟⠷⣶⣤⣀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⠈⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⢹⣿⣷⣮⣭⣛⡿⢶⣄⠈⢭⣝⣛⣛⡿⠿⣿⣿⣿⣿⣮⢪⡻⣿⣮⣝⡻⢿⣶⣤⣄⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⠘⡛⠿⠿⣿⣿⣿⣷⣮⣕⠈⣿⣿⣿⣿⣿⣷⣶⣾⣭⣿⣃⠹⣮⡙⢿⣿⣶⣭⡛⢿⣿⣷⣦⣄⣀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⠘⣿⣿⣶⣶⣭⣽⣛⡿⠇⢸⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣷⠘⢿⣦⡙⢿⣿⣿⣷⣮⣙⠿⣿⣿⣿⣶⣤⣀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⠑⢦⣄⡀⡀⡀⡀⡀⡀⡀⡀⡀⣿⣿⣿⣿⣿⣿⣿⣿⡀⢛⣛⣛⣛⣛⣛⣛⣛⣿⣿⣿⣿⣅⠈⢿⣿⣷⣝⠿⣿⣿⣿⣷⣦⣍⠉⠉⠉⠉⠉⠑⣂⠴⠂⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⠘⠿⣿⣷⣦⣀⡀⡀⡀⡀⡀⢲⣶⣶⣶⣤⣭⣭⣭⣥⡀⢻⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣷⡀⠻⣿⣿⣷⣌⡀⡀⡀⠈⠉⠙⠒⢀⣠⡴⠋⠁⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⠙⣷⣶⣯⣽⣟⣲⠄⡀⡀⢸⣿⣿⣿⣿⣿⣿⣿⣿⠧⢸⣿⣿⣿⣿⣿⣿⡿⠿⠿⣿⣛⣛⡀⡀⠙⠿⠿⠿⣷⣄⡀⡀⢀⣤⣶⠟⠋⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⢩⣭⣭⣽⣿⣟⣛⣓⣀⠨⣭⣭⣭⣷⣶⣶⣶⣾⡇⢘⣩⣭⣭⣵⣶⣶⣾⣿⣿⣿⣿⣿⣿⡀⡀⡀⡀⡀⢀⣀⣡⡴⠟⡿⠃⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⠿⠿⣿⣿⣿⣿⣿⣛⡀⣿⣿⣿⣿⣿⣿⡿⠿⢿⡀⢻⣿⣿⣿⣿⣿⣿⣿⡿⠿⠟⠛⣉⣠⠤⠴⠒⠛⠉⠁⡀⡀⡸⠁⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⢸⣿⣿⣿⠿⠿⣿⣟⡀⣋⣩⣭⣥⣶⣶⣾⣿⣿⡇⢸⡿⠿⠛⠛⢉⣁⠤⠤⠒⠊⠉⠁⡀⡀⡀⡀⡀⡀⡀⡀⡀⡇⡀⡀⠔⣊⣉⡙⠲⡄⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⣶⣶⣿⣿⠿⢿⣟⠂⣿⣿⣿⣿⠿⠿⠛⠛⠉⣁⠠⠄⠒⠂⠉⠁⡀⡀⡀⡀⡀⡀⡀⡀⡀⣀⣤⣤⣤⣤⣄⡀⠃⡀⡀⢪⠒⢦⠙⡆⢹⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⣭⣽⣶⣾⣿⠿⠟⠐⠋⠉⡀⡀⠄⠐⡀⠈⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⣀⣀⣀⣀⡴⢛⡽⢖⣚⣛⣒⠦⢍⡳⣄⣀⣈⣠⠞⣠⢇⡾⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⠐⠛⠉⠉⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡔⠶⡀⢐⠪⠝⠒⠛⠛⠓⠒⠫⠔⠩⡀⡀⡀⠉⠢⠑⠌⠚⠶⣶⡯⠵⠋⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/
/*⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀⡀*/