'use client';import {Button} from './ui/button';export function PrintSample(){return <Button className="print:hidden" onClick={()=>window.print()}>Print / save sample PDF</Button>}
