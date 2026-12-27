/** My solution as it is in the TUF-Solutions repository. */
export const rainCode = `class Solution {
public:
    int trap(vector<int>& height) {
        int n = static_cast<int>(height.size());
        if (n < 3) return 0;

        int left = 0, right = n - 1;
        int leftMax = 0, rightMax = 0;
        int water = 0;

        while (left < right) {
            if (height[left] <= height[right]) {
                if (height[left] >= leftMax) {
                    leftMax = height[left];
                } else {
                    water += leftMax - height[left];
                }
                ++left;
            } else {
                if (height[right] >= rightMax) {
                    rightMax = height[right];
                } else {
                    water += rightMax - height[right];
                }
                --right;
            }
        }

        return water;
    }
};`.split('\n');

export const rainSource = 'https://github.com/Samahith2311/TUF-Solutions/blob/main/DSA/General/trapping-rainwater/solution.cpp';
export const firstHeights: readonly number[] = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1];
export const TALLEST = 8;

export interface RainStep {
  /** Index into rainCode. */
  line: number;
  say: string;
  left: number;
  right: number;
  leftMax: number;
  rightMax: number;
  water: number;
  /** Water standing on each column so far. */
  held: readonly number[];
}

const lineOf = (text: string) => rainCode.findIndex((line) => line.includes(text));

/** Run the solution on `height` and note what every line did. */
export function traceRain(height: readonly number[]): RainStep[] {
  const steps: RainStep[] = [];
  const held = height.map(() => 0);
  let [left, right, leftMax, rightMax, water] = [0, height.length - 1, 0, 0, 0];
  const note = (code: string, say: string) => steps.push({ line: lineOf(code), say, left, right, leftMax, rightMax, water, held: [...held] });

  note('int left = 0', 'A pointer starts at each end.');
  while (left < right) {
    if (height[left] <= height[right]) {
      note('if (height[left] <= height[right])', `The left bar (${height[left]}) is not taller than the right one (${height[right]}), so move the left side.`);
      if (height[left] >= leftMax) {
        leftMax = height[left];
        note('leftMax = height[left];', `New tallest wall on the left: ${leftMax}.`);
      } else {
        held[left] = leftMax - height[left];
        water += held[left];
        note('water += leftMax', `This column holds ${held[left]} under the left wall.`);
      }
      left++;
      note('++left', 'Step right.');
    } else {
      note('if (height[left] <= height[right])', `The right bar (${height[right]}) is lower, so move the right side.`);
      if (height[right] >= rightMax) {
        rightMax = height[right];
        note('rightMax = height[right];', `New tallest wall on the right: ${rightMax}.`);
      } else {
        held[right] = rightMax - height[right];
        water += held[right];
        note('water += rightMax', `This column holds ${held[right]} under the right wall.`);
      }
      right--;
      note('--right', 'Step left.');
    }
  }
  note('return water;', `The pointers met. The answer is ${water}.`);
  return steps;
}
