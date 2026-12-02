// game.js
// Estado y reglas. Depende de globals de maze.js: MAZE, TUNNEL_ROW,
// PACMAN_START, GHOST_STARTS.

const DIRS = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};
const OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };

const PACMAN_SPEED = 0.125; // 1/8 celda/frame -> alinea cada 8 frames
const GHOST_SPEED = 0.1;    // 1/10 celda/frame
const PATROLLER_SCATTER_TARGET = { x: 1, y: 1 };

function createGhost( start ) {
  return {
    x: start.x,
    y: start.y,
    dir: 'up',
    speed: GHOST_SPEED,
    kind: start.kind,
    mode: 'chase',
    modeTimer: 0,
    scatterTarget: start.kind === 'patroller'
      ? { ...PATROLLER_SCATTER_TARGET }
      : null,
  };
}

// Crea una partida nueva. Copia MAZE (pristino) a game.grid para poder comer
// dots sin destruir el original, y reiniciar.
function createGame() {
  const grid = MAZE.map( ( row ) => row.slice() );
  // La celda de inicio de Pacman arranca sin dot.
  grid[ PACMAN_START.y ][ PACMAN_START.x ] = 0;

  let dots = 0;
  for ( const row of grid ) for ( const v of row ) if ( v === 2 ) dots++;

  return {
    state: 'start',
    score: 0,
    lives: 3,
    dotsRemaining: dots,
    ghostsReleased: false,
    grid,
    pacman: {
      x: PACMAN_START.x,
      y: PACMAN_START.y,
      dir: 'left',
      nextDir: null,
      speed: PACMAN_SPEED,
    },
    ghosts: GHOST_STARTS.map( createGhost ),
  };
}

function aligned( v ) {
  return Math.abs( v - Math.round( v ) ) < 1e-3;
}

// Una celda es muro para el actor dado?
//   pacman: bloqueado por pared (1) y puerta (3)
//   ghost:  bloqueado solo por pared (1)
function isWall( grid, x, y, actor ) {
  if ( y < 0 || y >= grid.length ) return true;
  if ( x < 0 || x >= grid[ 0 ].length ) return true;
  const v = grid[ y ][ x ];
  if ( v === 1 ) return true;
  if ( v === 3 && actor === 'pacman' ) return true;
  return false;
}

// Puede el actor avanzar desde (x,y) en la direccion dir?
function canMove( grid, x, y, dir, actor ) {
  const d = DIRS[ dir ];
  if ( !d ) return false;
  const tx = x + d.x;
  const ty = y + d.y;
  // Tunel: salir por un borde en la fila del tunel siempre es valido.
  if ( ty === TUNNEL_ROW && ( tx < 0 || tx >= grid[ 0 ].length ) ) return true;
  return !isWall( grid, tx, ty, actor );
}

function wrapTunnel( a, width ) {
  if ( Math.round( a.y ) === TUNNEL_ROW ) {
    if ( a.x < 0 ) a.x += width;
    else if ( a.x >= width ) a.x -= width;
  }
}

function ghostChoices( grid, g ) {
  const options = Object.keys( DIRS ).filter(
    ( dir ) => dir !== OPPOSITE[ g.dir ] &&
      canMove( grid, g.x, g.y, dir, 'ghost' )
  );
  // Sin salida (callejon): permitir el giro de 180.
  return options.length ? options : [ OPPOSITE[ g.dir ] ];
}

function targetAheadOfPacman( game ) {
  const grid = game.grid;
  const p = game.pacman;
  const direction = DIRS[ p.dir ];
  let x = Math.round( p.x );
  let y = Math.round( p.y );

  for ( let distance = 0; distance < 4; distance++ ) {
    const nextX = x + direction.x;
    const nextY = y + direction.y;
    if ( !canMove( grid, x, y, p.dir, 'pacman' ) ) break;
    x = nextX < 0 ? grid[ 0 ].length - 1 : nextX >= grid[ 0 ].length ? 0 : nextX;
    y = nextY;
  }
  return { x, y };
}

function directionToward( g, choices, target ) {
  let best = choices[ 0 ];
  let bestDist = Infinity;
  for ( const dir of choices ) {
    const d = DIRS[ dir ];
    const distance = Math.abs( g.x + d.x - target.x ) +
      Math.abs( g.y + d.y - target.y );
    if ( distance < bestDist ) {
      bestDist = distance;
      best = dir;
    }
  }
  return best;
}

function movePacman( game ) {
  const p = game.pacman;
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( p.x ) && aligned( p.y ) ) {
    p.x = Math.round( p.x );
    p.y = Math.round( p.y );

    // Aplicar giro pendiente si es posible.
    if ( p.nextDir && canMove( grid, p.x, p.y, p.nextDir, 'pacman' ) ) {
      p.dir = p.nextDir;
      p.nextDir = null;
    }
    // Comer dot.
    if ( grid[ p.y ][ p.x ] === 2 ) {
      grid[ p.y ][ p.x ] = 0;
      game.score += 10;
      game.dotsRemaining--;
    }
    // Si no puede seguir, se detiene en la celda.
    if ( !canMove( grid, p.x, p.y, p.dir, 'pacman' ) ) return;
  }

  const d = DIRS[ p.dir ];
  p.x += d.x * p.speed;
  p.y += d.y * p.speed;
  wrapTunnel( p, width );
}

function decideGhost( game, g ) {
  const grid = game.grid;
  const p = game.pacman;
  const choices = ghostChoices( grid, g );

  if ( g.kind === 'hunter' ) {
    g.dir = directionToward( g, choices, {
      x: Math.round( p.x ),
      y: Math.round( p.y ),
    } );
  } else if ( g.kind === 'ambusher' ) {
    g.dir = directionToward( g, choices, targetAheadOfPacman( game ) );
  } else if ( g.kind === 'patroller' ) {
    const target = g.mode === 'scatter'
      ? g.scatterTarget
      : { x: Math.round( p.x ), y: Math.round( p.y ) };
    g.dir = directionToward( g, choices, target );
  } else if ( g.kind === 'random' ) {
    const forwardAvailable = canMove( grid, g.x, g.y, g.dir, 'ghost' );
    const intersection = choices.length > 1;
    if ( !forwardAvailable || intersection ) {
      g.dir = choices[ Math.floor( Math.random() * choices.length ) ];
    }
  }
}

function updatePatroller( g, deltaSeconds ) {
  if ( g.kind !== 'patroller' ) return;

  g.modeTimer += deltaSeconds;
  const modeDuration = g.mode === 'chase' ? 6 : 4;
  if ( g.modeTimer >= modeDuration ) {
    g.mode = g.mode === 'chase' ? 'scatter' : 'chase';
    g.modeTimer -= modeDuration;
  }
}

function moveGhost( game, g ) {
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( g.x ) && aligned( g.y ) ) {
    g.x = Math.round( g.x );
    g.y = Math.round( g.y );
    decideGhost( game, g );
    if ( !canMove( grid, g.x, g.y, g.dir, 'ghost' ) ) return;
  }

  const d = DIRS[ g.dir ];
  g.x += d.x * g.speed;
  g.y += d.y * g.speed;
  wrapTunnel( g, width );
}

function releaseGhosts( game ) {
  if ( game.ghostsReleased ) return;

  for ( const g of game.ghosts ) {
    const release = GHOST_RELEASES[ g.kind ];
    if ( !release ) continue;
    g.x = release.x;
    g.y = release.y;
  }
  game.ghostsReleased = true;
}

function resetPositions( game ) {
  const p = game.pacman;
  p.x = PACMAN_START.x;
  p.y = PACMAN_START.y;
  p.dir = 'left';
  p.nextDir = null;
  game.ghostsReleased = false;
  game.ghosts.forEach( ( g, i ) => {
    g.x = GHOST_STARTS[ i ].x;
    g.y = GHOST_STARTS[ i ].y;
    g.dir = 'up';
    g.mode = 'chase';
    g.modeTimer = 0;
    g.scatterTarget = GHOST_STARTS[ i ].kind === 'patroller'
      ? { ...PATROLLER_SCATTER_TARGET }
      : null;
  } );
}

function collides( a, b ) {
  return Math.abs( a.x - b.x ) < 0.5 && Math.abs( a.y - b.y ) < 0.5;
}

function update( game, deltaSeconds = 1 / 60 ) {
  releaseGhosts( game );
  movePacman( game );
  game.ghosts.forEach( ( g ) => {
    updatePatroller( g, deltaSeconds );
    moveGhost( game, g );
  } );

  for ( const g of game.ghosts ) {
    if ( collides( game.pacman, g ) ) {
      game.lives--;
      if ( game.lives <= 0 ) {
        game.state = 'lost';
        return;
      }
      resetPositions( game );
      break;
    }
  }

  if ( game.dotsRemaining <= 0 ) game.state = 'won';
}

window.createGame = createGame;
window.update = update;
window.DIRS = DIRS;
