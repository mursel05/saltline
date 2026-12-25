const SLLowLook = (() => {
  const LAMPS = 4;
  const LAMP_REACH = 13;
  const lamps = { value: Array.from({ length: LAMPS }, () => new ut.Vector4()) };
  const roomMin = { value: new ut.Vector3() };
  const roomMax = { value: new ut.Vector3() };

  const pick = (low, full) => `
#if NUM_HEMI_LIGHTS > 0
${low}
#else
${full}
#endif
`;

  const HELPERS = `
#if NUM_HEMI_LIGHTS > 0
float lowOutdoors = 1.0;
float lowGloss = 0.05;
float lowShine = 24.0;
float lowSunlit = 1.0;
float lowOcclusion = 1.0;
vec3 lowSkyColor( vec3 d ) {
  float toSun = clamp( dot( normalize( d.xz + vec2( 1e-5 ) ), vec2( 0.9405, 0.3398 ) ) * 0.5 + 0.5, 0.0, 1.0 );
  float t2 = toSun * toSun;
  vec3 horizon = mix( vec3( 0.18, 0.24, 0.32 ), vec3( 1.7, 0.85, 0.36 ), t2 * t2 * t2 );
  return mix( horizon, vec3( 0.10, 0.13, 0.18 ), smoothstep( 0.0, 0.45, d.y ) );
}
float lowShadow( sampler2D map, vec2 size, vec4 coord ) {
  vec3 s = coord.xyz / coord.w;
  if ( s.x <= 0.0 || s.x >= 1.0 || s.y <= 0.0 || s.y >= 1.0 || s.z > 1.0 ) return 1.0;
  vec2 texel = 1.0 / size, p = s.xy * size - 0.5, f = fract( p ), at = ( floor( p ) + 0.5 ) * texel;
  vec4 lit = step( vec4( s.z - 0.0004 ), vec4(
    unpackRGBAToDepth( texture2D( map, at ) ),
    unpackRGBAToDepth( texture2D( map, at + vec2( texel.x, 0.0 ) ) ),
    unpackRGBAToDepth( texture2D( map, at + vec2( 0.0, texel.y ) ) ),
    unpackRGBAToDepth( texture2D( map, at + texel ) ) ) );
  return mix( mix( lit.x, lit.y, f.x ), mix( lit.z, lit.w, f.x ), f.y );
}
#endif
`;

  const FLAT_NORMAL = `
float faceDirection = gl_FrontFacing ? 1.0 : -1.0;
#ifdef FLAT_SHADED
  vec3 normal = normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) );
#else
  vec3 normal = normalize( vNormal );
  #ifdef DOUBLE_SIDED
    normal *= faceDirection;
  #endif
#endif
vec3 nonPerturbedNormal = normal;
`;

  const LIGHT = `
{
  vec3 lowView = normalize( vViewPosition );
  vec3 lowSun = directionalLights[ 0 ].direction;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if ( receiveShadow ) lowSunlit = lowShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, vDirectionalShadowCoord[ 0 ] );
  #endif
  vec3 lowDirect = directionalLights[ 0 ].color * ( max( dot( normal, lowSun ), 0.0 ) * lowSunlit );
  reflectedLight.directSpecular = directionalLights[ 0 ].color * ( pow( max( dot( normal, normalize( lowSun + lowView ) ), 0.0 ), lowShine ) * lowGloss * lowSunlit );
  #if NUM_DIR_LIGHTS > 1
    vec3 lowKey = directionalLights[ 1 ].direction;
    lowDirect += directionalLights[ 1 ].color * max( dot( normal, lowKey ), 0.0 );
    reflectedLight.directSpecular += directionalLights[ 1 ].color * ( pow( max( dot( normal, normalize( lowKey + lowView ) ), 0.0 ), lowShine ) * lowGloss * 4.0 );
  #endif
  vec3 lowRoom = vec3( 1.0, 0.8, 0.56 ) * ( 0.8 + 0.2 * dot( normal, hemisphereLights[ 0 ].direction ) );
  vec3 lowAmbient = mix( lowRoom, getHemisphereLightIrradiance( hemisphereLights[ 0 ], normal ), lowOutdoors );
  reflectedLight.directDiffuse = diffuseColor.rgb * RECIPROCAL_PI * lowDirect;
  reflectedLight.indirectDiffuse = diffuseColor.rgb * RECIPROCAL_PI * lowAmbient * lowOcclusion;
}
`;

  const WORLD_VARYING = `
#if NUM_HEMI_LIGHTS > 0
varying vec3 vLowWorld;
#endif
`;

  const WORLD_POSITION = `
#ifdef SL_TRIPLANAR
  vSlPos = position; vSlONrm = normal;
#endif
  vec4 lowWorld = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    lowWorld = instanceMatrix * lowWorld;
  #endif
  vLowWorld = ( modelMatrix * lowWorld ).xyz;
`;

  const ROOM_UNIFORMS = `
uniform vec4 uLowLamps[${LAMPS}]; uniform vec3 uLowRoomMin, uLowRoomMax;
`;

  const SURFACE = `
#ifdef SL_TRIPLANAR
  vec3 lowAxis = abs( vSlONrm ), lowAt = vSlPos * uSlUv.z;
  slUv = lowAxis.x > lowAxis.y && lowAxis.x > lowAxis.z ? lowAt.zy : ( lowAxis.y > lowAxis.z ? lowAt.xz : lowAt.xy );
#else
  slUv = vMapUv * uSlUv.xy;
#endif
  vec4 sampledDiffuseColor = texture2D( map, slUv );
  slORM = texture2D( roughnessMap, slUv );
`;

  const FINISH = `
{
  bool lowInRoom = all( greaterThan( vLowWorld, uLowRoomMin ) ) && all( lessThan( vLowWorld, uLowRoomMax ) );
  lowOutdoors = lowInRoom ? 0.0 : 1.0;
  float lowWet = uSlWet * lowOutdoors;
  float lowRough = clamp( roughness * slORM.g * mix( 1.0, uSlWetP.y, 0.45 * lowWet ), 0.12, 1.0 );
  float lowMetal = metalness * slORM.b;
  lowOcclusion = slORM.r * slORM.r;
  lowShine = exp2( 9.0 - 8.0 * lowRough );
  lowGloss = ( lowShine + 8.0 ) * 0.0016 * mix( 1.0, 25.0 * diffuseColor.g, lowMetal );
  diffuseColor.rgb *= ( 1.0 - uSlWetP.x * lowWet * 0.6 ) * ( 0.6 + 0.4 * slORM.r ) * ( 1.0 - 0.62 * lowMetal );
}
`;

  const LAMPLIGHT = `
  if ( lowOutdoors < 0.5 ) {
    vec3 lowWorldNormal = inverseTransformDirection( normal, viewMatrix );
    float lowLamp = 0.0;
    for ( int i = 0; i < ${LAMPS}; i ++ ) {
      vec3 d = uLowLamps[ i ].xyz - vLowWorld;
      float d2 = dot( d, d ), fade = max( 1.0 - d2 / ${(LAMP_REACH * LAMP_REACH).toFixed(1)}, 0.0 );
      lowLamp += uLowLamps[ i ].w * fade * fade * max( dot( lowWorldNormal, d ) * inversesqrt( d2 ) * 0.75 + 0.25, 0.0 ) / ( d2 + 1.0 );
    }
    reflectedLight.indirectDiffuse += diffuseColor.rgb * RECIPROCAL_PI * vec3( 1.0, 0.53, 0.23 ) * lowLamp * lowOcclusion;
  }
`;

  const GUN = "lowGloss = 0.16; lowShine = 30.0;";

  const GUN_SHEEN = `
  reflectedLight.indirectSpecular = getHemisphereLightIrradiance( hemisphereLights[ 0 ], reflect( -normalize( vViewPosition ), normal ) ) * 0.03;
`;

  const GROUND = `
{
  vec2 gxz = vGWorld.xz;
  vec2 muv = ( gxz - uMaskRect.xy ) * uMaskRect.z;
  float mIn = smoothstep( 0.0, 0.05, min( min( muv.x, 1.0 - muv.x ), min( muv.y, 1.0 - muv.y ) ) );
  vec4 mk = mix( vec4( 0.66, 0.5, 0.0, 0.5 ), texture2D( uMask, muv ), mIn );
  vec4 d1 = texture2D( uDetail, gxz * 0.21 );
  vec4 d2 = texture2D( uDetail, gxz * 1.37 + 0.37 );
  vec2 sf = ( 0.5 - abs( fract( gxz / 6.0 ) - 0.5 ) ) * 6.0;
  float jd = min( sf.x, sf.y ), jw = fwidth( jd ) + 1e-4;
  float tar = ( 1.0 - smoothstep( 0.035 - jw, 0.035 + jw, jd ) ) * clamp( 0.035 / jw, 0.0, 1.0 );
  float conc = smoothstep( 15.6, 16.6, gxz.x );
  vec3 alb = mix( vec3( 0.125, 0.125, 0.13 ), vec3( 0.22, 0.215, 0.2 ), conc ) * ( 0.8 + 0.4 * d1.g ) * ( 0.62 + 0.76 * d2.r );
  alb += vec3( 0.11, 0.105, 0.095 ) * smoothstep( 0.55, 0.75, d2.a ) * ( 1.0 - conc * 0.6 );
  alb = mix( alb, vec3( 0.018, 0.018, 0.02 ), tar * 0.9 ) * ( 1.0 - 0.62 * mk.b );
  vec2 kuv = ( gxz - uMarkRect.xy ) * uMarkRect.zw;
  vec3 mp = texture2D( uMarks, kuv ).rgb * step( 0.0, kuv.x ) * step( kuv.x, 1.0 ) * step( 0.0, kuv.y ) * step( kuv.y, 1.0 );
  float wt = mix( 0.3, 0.56, clamp( mk.a * 1.25 - 0.22 + mp.b * 0.6, 0.0, 1.0 ) );
  float keep = smoothstep( wt - 0.1, wt + 0.1, d1.a * 0.4 + d2.a * 0.35 + d2.r * 0.25 ) * ( 0.72 + 0.28 * d1.g );
  alb *= 1.0 - 0.5 * mp.b;
  alb = mix( alb, vec3( 0.42, 0.27, 0.03 ), mp.r * keep * 0.9 );
  alb = mix( alb, vec3( 0.34, 0.34, 0.32 ), mp.g * keep * 0.9 );
  float depth = 0.5 - mk.r + ( d1.g - 0.5 ) * 0.09;
  gPuddle = smoothstep( 0.0, 0.05, depth ) * uWetG;
  gWet = smoothstep( -0.6, 0.0, depth ) * uWetG;
  alb *= mix( 0.95, 0.5, gWet );
  diffuseColor.rgb *= mix( alb, alb * 0.55, gPuddle );
  gNxz = ( d2.rg - 0.5 ) * ( 1.0 - gPuddle ) * 1.1;
  lowGloss = mix( 0.03, 0.24, gWet );
  lowShine = mix( 9.0, 90.0, gPuddle );
}
`;

  const GROUND_SKY = `
{
  vec3 gV = normalize( cameraPosition - vGWorld );
  float graze = 1.0 - clamp( gV.y, 0.0, 1.0 ), g2 = graze * graze;
  float mirror = mix( 0.02, 0.075, gPuddle ) + mix( 0.22, 0.9, gPuddle ) * g2 * g2 * graze;
  reflectedLight.indirectSpecular = lowSkyColor( vec3( -gV.x, gV.y, -gV.z ) ) * mirror * mix( 0.35, 1.0, max( gPuddle, gWet ) ) * mix( 0.6, 1.0, lowSunlit );
}
`;

  const SEA = `
{
  vec2 sxz = vGWorld.xz;
  gSDist = length( cameraPosition - vGWorld );
  vec2 t1 = texture2D( uDetailN, sxz * 0.113 + uTime * vec2( -0.021, 0.009 ) ).ba - 0.5;
  vec2 t2 = texture2D( uDetailN, sxz * 0.031 + uTime * vec2( -0.007, -0.004 ) ).ba - 0.5;
  gNxz = t1 * 0.34 + t2 * 0.4;
  diffuseColor.rgb *= vec3( 0.0045, 0.013, 0.017 );
  lowGloss = 0.5;
  lowShine = 160.0;
}
`;

  const SEA_SKY = `
{
  vec3 sV = normalize( cameraPosition - vGWorld );
  vec3 sN = normalize( vec3( -gNxz.x, 1.0, -gNxz.y ) );
  float graze = 1.0 - max( dot( sV, sN ), 0.0 ), g2 = graze * graze;
  vec3 r = reflect( -sV, sN );
  reflectedLight.indirectSpecular = lowSkyColor( vec3( r.x, abs( r.y ), r.z ) ) * ( 0.02 + 0.8 * g2 * g2 * graze );
}
`;

  function install() {
    const replace = (chunk, low) => (Yt[chunk] = pick(low, Yt[chunk]));
    Yt.lights_pars_begin += HELPERS;
    replace("lights_physical_pars_fragment", "");
    replace("normal_fragment_begin", FLAT_NORMAL);
    replace("normal_fragment_maps", "");
    replace("lights_physical_fragment", "");
    replace("lights_fragment_begin", LIGHT);
    replace("lights_fragment_maps", "");
    replace("lights_fragment_end", "");
    replace("aomap_fragment", "");
  }

  function lightRoom({ interiorBoxes: [room] = [], shedLights = [] }) {
    room ? roomMin.value.copy(room.min).subScalar(0.05) : roomMin.value.setScalar(0);
    room ? roomMax.value.copy(room.max).addScalar(0.05) : roomMax.value.setScalar(0);
    lamps.value.forEach((lamp, i) => {
      const light = shedLights[i];
      light ? lamp.set(...light.getWorldPosition(new ut.Vector3()), light.intensity) : lamp.set(0, 0, 0, 0);
    });
  }

  return {
    pick,
    install,
    lightRoom,
    uniforms: { uLowLamps: lamps, uLowRoomMin: roomMin, uLowRoomMax: roomMax },
    WORLD_VARYING,
    WORLD_POSITION,
    ROOM_UNIFORMS,
    SURFACE,
    FINISH,
    LAMPLIGHT,
    GUN,
    GUN_SHEEN,
    GROUND,
    GROUND_SKY,
    SEA,
    SEA_SKY,
  };
})();
