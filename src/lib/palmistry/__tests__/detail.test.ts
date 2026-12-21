import {expect,it} from "vitest"
import {imaging,network} from "../detail"
it("separates thin and broad folds while suppressing flat regions",()=>{
 const data=new Uint8ClampedArray(120*100*4)
 for(let i=0;i<12000;i++){
 const x=i%120
 data.fill(190-75*Math.exp(-((x-28)**2)/2)-86*Math.exp(-((x-83)**2)/21),i*4,i*4+4)
 }
 const layers=imaging({width:120,height:100,data} as ImageData)
 const {keep,groups}=network(layers,.018,12)
 expect(groups).toBe(2)
 expect(keep[6028]).toBe(2)
 expect(keep[6083]).toBe(2)
 expect(keep[6050]).toBe(0)
 expect(network(layers,.018,12000).groups).toBe(0)
})
