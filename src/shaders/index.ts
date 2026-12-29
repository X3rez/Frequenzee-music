import { ShaderChunk } from 'three';
import common from './common.glsl?raw';
import noise from './noise.glsl?raw';
import palette from './palette.glsl?raw';
import ribbon from './ribbon.glsl?raw';
import signal from './signal.glsl?raw';

/** Disponibles en cualquier shader con `#include <fz_noise>`, etc. */
Object.assign(ShaderChunk, { fz_common: common, fz_noise: noise, fz_palette: palette, fz_ribbon: ribbon, fz_signal: signal });
