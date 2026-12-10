import { WebGLProgramParametersWithUniforms } from "three"
import { spacebitsChunks, SpacebitsChunks, SpacebitsMaterial } from "@components/entities/spacebits-material"
import { createMaterialPool } from "@components/entities/material-pool"

export class CrystalMaterial extends SpacebitsMaterial {
    chunks: SpacebitsChunks = {
        ...spacebitsChunks,
        spacebits_color: spacebitsChunks.spacebits_color + /* glsl */`
            float bottom = 0.;
            float top = .65;
            float shade = clamp((vWorldPosition.y - bottom) / (top - bottom), 0., 1.);
            int dithered = ditherStep(gl_FragCoord.xy, shade, 2., .6);

            if (dithered == 0) {
                discard;
            }
        `,
    }

    onBeforeCompile(shader: WebGLProgramParametersWithUniforms) {
        super.onBeforeCompile(shader)
    }
}

export const crystalMaterial = new CrystalMaterial()
export const crystalMaterialPool = createMaterialPool(crystalMaterial, () => new CrystalMaterial(), 3)
