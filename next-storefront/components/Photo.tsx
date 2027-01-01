'use client';
import Image,{type ImageProps} from 'next/image';import {canSize,photoLoader} from '../lib/photo.mjs';
/** next/image for shop photos. Sizes come from /photos/, which is stored close to the visitor; other pictures work as before. */
export default function Photo(props:ImageProps){return <Image {...props} loader={!props.unoptimized&&canSize(props.src)?photoLoader:undefined}/>}
