// Entry for the world's paths (/, /projects/..., the islands). The page arrives as plain HTML with
// the world's shell beside it (site/pages/world.mjs); site/boot.js has already chosen which shows.
// If the world can run, load it; if not, fall back to the plain page.
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/plain.css';
import '../world/styles/style.css';
import '../world/styles/pages.css';
import '../world/styles/console.css';
import '../world/styles/handoff.css';

const root = document.documentElement;

function plain(why) {
  root.classList.remove('world', 'boot-dev', 'from-gazette');
  if (why) console.warn(`benratkey.com: ${why}; showing the plain page`);
}

/** Can this browser actually make a WebGL 2 context? (The class in boot.js only checked it exists.) */
function webgl2() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch (e) {
    return false;
  }
}

if (root.classList.contains('world')) {
  if (!webgl2()) plain('WebGL 2 is not available');
  else {
    import('../world/projects.js')
      .then((m) => m.prepare())
      .then(() => import('../world/main.js'))
      .catch((e) => {
        console.error(e);
        plain('the world could not start');
      });
  }
}
