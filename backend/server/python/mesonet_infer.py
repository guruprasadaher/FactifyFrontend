import argparse
import json
import sys
import os
import time


def parse_args():
    p = argparse.ArgumentParser()
    p.add_argument('--repo', required=True, help='Path to local MesoNet repo')
    p.add_argument('--weights', required=True, help='Path to pretrained weights (.h5)')
    p.add_argument('--input', required=True, help='Image or video path')
    p.add_argument('--frames', default='16', help='Frames to sample for videos')
    p.add_argument('--threshold', default='0.5', help='Classification threshold')
    p.add_argument('--invert-prob', action='store_true', help='Invert predicted probability if model outputs prob(real)')
    p.add_argument('--output-index', type=int, default=None, help='Use this index when model outputs a vector (e.g., softmax[2])')
    return p.parse_args()


def import_mesonet(repo_dir: str):
    sys.path.insert(0, repo_dir)
    try:
        # Adjust import path according to your MesoNet clone
        from MesoNet import Meso4  # type: ignore
        return Meso4
    except Exception as e:
        print(f"[mesonet] import error: {e}", file=sys.stderr)
        sys.exit(2)


def is_video(path_):
    ext = os.path.splitext(path_)[1].lower()
    return ext in ['.mp4', '.mov', '.mkv', '.webm', '.avi']


def main():
    t0 = time.time()
    args = parse_args()
    Meso4 = import_mesonet(args.repo)

    import numpy as np  # lazy import
    import cv2

    # build model and load weights
    model = Meso4()
    try:
        model.load_weights(args.weights)
    except Exception as e:
        print(f"[mesonet] load_weights error: {e}", file=sys.stderr)
        sys.exit(3)

    def preprocess(img):
        img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        img = cv2.resize(img, (256, 256), interpolation=cv2.INTER_AREA)
        img = img.astype(np.float32) / 255.0
        return img

    input_type = 'video' if is_video(args.input) else 'image'
    frames_eval = 0
    try:
        if input_type == 'image':
            img = cv2.imread(args.input)
            if img is None:
                raise RuntimeError('Failed to read image')
            x = preprocess(img)[None, ...]
            raw = model.predict(x, verbose=0)
            # raw shape may be (1, 1) or (1, N)
            if hasattr(raw, 'shape') and len(getattr(raw, 'shape')) >= 2 and raw.shape[1] > 1:
                idx = args.output_index if args.output_index is not None else 0
                idx = max(0, min(int(idx), int(raw.shape[1]) - 1))
                prob_fake = float(raw[0][idx])
            else:
                prob_fake = float(raw[0][0])
            if args.invert_prob:
                prob_fake = 1.0 - prob_fake
            frames_eval = 1
        else:
            cap = cv2.VideoCapture(args.input)
            if not cap.isOpened():
                raise RuntimeError('Failed to open video')
            total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 0
            want = max(1, int(args.frames))
            idxs = np.linspace(0, max(0, total-1), num=want, dtype=int) if total > 0 else np.arange(want)
            probs = []
            cur = 0
            for i in idxs:
                if total > 0:
                    cap.set(cv2.CAP_PROP_POS_FRAMES, int(i))
                ok, frame = cap.read()
                if not ok or frame is None:
                    continue
                x = preprocess(frame)[None, ...]
                raw = model.predict(x, verbose=0)
                if hasattr(raw, 'shape') and len(getattr(raw, 'shape')) >= 2 and raw.shape[1] > 1:
                    idx = args.output_index if args.output_index is not None else 0
                    idx = max(0, min(int(idx), int(raw.shape[1]) - 1))
                    p = float(raw[0][idx])
                else:
                    p = float(raw[0][0])
                if args.invert_prob:
                    p = 1.0 - p
                probs.append(p)
                cur += 1
            cap.release()
            frames_eval = cur
            if frames_eval == 0:
                print('[mesonet] inference error: no frames decoded', file=sys.stderr)
                sys.exit(4)
            prob_fake = float(np.mean(probs)) if probs else 0.0
    except Exception as e:
        print(f"[mesonet] inference error: {e}", file=sys.stderr)
        sys.exit(4)

    threshold = float(args.threshold)
    label = 'fake' if prob_fake >= threshold else 'real'
    out = {
        "success": True,
        "label": label,
        "score": prob_fake,
        "threshold": threshold,
        "meta": {
            "inputType": input_type,
            "framesEvaluated": frames_eval
        }
    }
    print(json.dumps(out))


if __name__ == '__main__':
    main()
