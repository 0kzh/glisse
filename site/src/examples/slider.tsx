import { Slider } from "glisse";
import { useState } from "react";

export default function Example() {
  const [volume, setVolume] = useState(40);
  return <Slider aria-label="Volume" value={volume} onValueChange={setVolume} style={{ width: 260 }} />;
}
