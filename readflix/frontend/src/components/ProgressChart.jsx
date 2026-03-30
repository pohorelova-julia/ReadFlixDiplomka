import {
 LineChart,
 Line,
 XAxis,
 YAxis,
 Tooltip
} from "recharts"

function ProgressChart({data}){

 return(

  <LineChart
   width={500}
   height={300}
   data={data}
  >

   <XAxis dataKey="date"/>

   <YAxis/>

   <Tooltip/>

   <Line
    type="monotone"
    dataKey="pages"
    stroke="#e50914"
   />

  </LineChart>

 )

}

export default ProgressChart