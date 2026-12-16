# Beta Mechanic

An automotive editorial site built with semantic HTML, modular JavaScript, CSS, and Three.js for the interactive driving and inspection scenes.

## Build

The static build uses Node.js and has no package dependencies:

```sh
npm run build
```

The build checks JavaScript syntax and local HTML/CSS references, then copies the site and its images and 3D models into `dist/` for static hosting.

## Run locally

Serve the project folder with any static web server. For example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. The Three.js modules are loaded from jsDelivr, so the 3D experiences need an internet connection and WebGL support.
