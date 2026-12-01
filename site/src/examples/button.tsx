import { Button } from "glisse";

export default function Example() {
  return (
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
      <Button>Cancel</Button>
      <Button variant="filled">Continue</Button>
      <Button destructive>Delete</Button>
      <Button tint="#ff9500" variant="filled">
        Remind me
      </Button>
    </div>
  );
}
