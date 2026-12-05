import { Color, MeshPhongMaterial, Vector2, WebGLProgramParametersWithUniforms } from "three"
import { MAP_CELL_SIZE, MAP_WIDTH } from "@lib/world/terrain"
import { syncLights } from "@components/effects/lights/lights"
import { lightsChunk, makeLightsUniform } from "@components/effects/lights/light-shader"
import dithering from "@shaders/dither.glsl"
import noise from "@shaders/noise.glsl"
import utils from "@shaders/utils.glsl"
import easings from "@shaders/easings.glsl"
import { ndelta } from "@lib/helpers/utils"
import { shockwavesChunk, shockwavesUniform, updateShockwaves } from "./shockwaves"
import { crystalLightsChunk, crystalLightsUniform, crystalPaletteUniform, updateCrystalLights } from "./crystal-lights"

const palette = [
    "#000014",
    "#00003b",
    "#20286d",
    "#3d4c96",
].map(i => new Color(i).convertLinearToSRGB())

const lightsUniform = makeLightsUniform()

// seconds, from the clamped delta so it doesnt jump after a pause
const timeUniform = { value: 0 }

let lastTime = performance.now()

function tick(time: number) {
    const delta = ndelta((time - lastTime) / 1000)

    lastTime = time
    timeUniform.value += delta

    updateShockwaves(delta)
    updateCrystalLights(delta)
    syncLights(lightsUniform)

    requestAnimationFrame(tick)
}

requestAnimationFrame(tick)

export class TerrainMaterial extends MeshPhongMaterial {
    constructor() {
        super({
            shininess: 6,
            specular: "#000",
            toneMapped: false,
            color: "#212629",
        })
    }

    customProgramCacheKey() {
        return "terrain"
    }

    onBeforeCompile(shader: WebGLProgramParametersWithUniforms) {
        shader.uniforms.uCellSize = { value: MAP_CELL_SIZE }
        // cell edges on x sit at (ix - w / 2) * cellsize
        shader.uniforms.uGridOffset = {
            value: new Vector2((MAP_WIDTH / 2 * MAP_CELL_SIZE) % MAP_CELL_SIZE, 0)
        }
        shader.uniforms.uPalette = { value: palette }
        shader.uniforms.uCrystalPalette = crystalPaletteUniform
        // luma stretched from this range to the full palette
        shader.uniforms.uLumaRange = { value: new Vector2(0, .4) }
        shader.uniforms.uDither = { value: 1 }
        shader.uniforms.uLineWidth = { value: 1.5 }
        shader.uniforms.uExplosionShockwaves = shockwavesUniform
        shader.uniforms.uLights = lightsUniform
        shader.uniforms.uTime = timeUniform
        shader.uniforms.uCrystalLights = crystalLightsUniform

        const shared = /* glsl */`
            varying vec3 vGridPosition;
            varying vec3 vGridNormal;

            uniform float uTime;
        `

        shader.vertexShader = shader.vertexShader
            .replace("#include <common>", /* glsl */`
                #include <common>
                ${shared}
            `)
            .replace("#include <begin_vertex>", /* glsl */`
                #include <begin_vertex>

                #ifdef USE_INSTANCING
                    mat4 gridMatrix = modelMatrix * instanceMatrix;
                #else
                    mat4 gridMatrix = modelMatrix;
                #endif

                vGridPosition = (gridMatrix * vec4(transformed, 1.)).xyz;
                vGridNormal = normalize(mat3(gridMatrix) * objectNormal);
            `)

        shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", /* glsl */`
                #include <common>
                ${shared}

                uniform float uCellSize;
                uniform vec2 uGridOffset;
                #define PALETTE_SIZE ${palette.length}
                uniform vec3 uPalette[PALETTE_SIZE];
                uniform vec2 uLumaRange;
                uniform float uDither;
                uniform float uLineWidth;

                ${dithering}
                ${noise}
                ${utils}
                ${easings}
                ${lightsChunk}
                ${shockwavesChunk}
                ${crystalLightsChunk}
            `)
            .replace("#include <dithering_fragment>", /* glsl */`
                #include <dithering_fragment>

                vec2 cell = (vGridPosition.xz - uGridOffset) / uCellSize;
                // pixels to the nearest cell edge
                vec2 dist = abs(fract(cell - .5) - .5) / max(fwidth(cell), vec2(.0001));
                // walls facing an axis would be all line on that axis, so mask it out
                vec2 mask = step(abs(vGridNormal.xz), vec2(.5));
                // half the width on each side of the edge
                float line = step(min(dist.x + (1. - mask.x) * 1e3, dist.y + (1. - mask.y) * 1e3), uLineWidth * .5);
 
                gl_FragColor.rgb = mix(
                    gl_FragColor.rgb * .5,
                    gl_FragColor.rgb,
                    map(abs(vGridPosition.x), 4., 6., 1., 0.)
                        * smoothstep(.2, .9, noise(vGridPosition.xz * .1))
                );
                gl_FragColor.rgb *= 1. - line * .1;
                gl_FragColor.rgb = mix(
                    gl_FragColor.rgb ,
                    vec3(0.),
                    smoothstep(0., -6., vGridPosition.y)
                );

                float shade = map(luma(gl_FragColor.rgb), uLumaRange.x, uLumaRange.y, 0., 1.);

                gl_FragColor.rgb = uPalette[ditherStep(gl_FragCoord.xy, shade, float(PALETTE_SIZE), uDither)];

                applyShockwaves(vGridPosition);
                applyCrystalLights(vGridPosition, uTime);
                applyLights(vGridPosition);
            `)
    }
}

export const terrainMaterial = new TerrainMaterial()
