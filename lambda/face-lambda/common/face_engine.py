import os
import numpy as np

# Baked into the image under the task root (see Dockerfile); /tmp is empty at runtime.
MODEL_BASE_PATH = os.path.join(os.environ.get("LAMBDA_TASK_ROOT", "/var/task"), "insightface")
MODEL_NAME = "buffalo_l"

_face_app = None


def _model_exists_locally():
    model_root = os.path.join(MODEL_BASE_PATH, "models", MODEL_NAME)
    return os.path.exists(model_root) and any(os.scandir(model_root))


def get_model():
    """Lazily load InsightFace. The model files are baked into the image
    under $LAMBDA_TASK_ROOT/insightface/models/buffalo_l by the Dockerfile, so this never
    needs to hit S3 or the network."""
    global _face_app
    if _face_app:
        return _face_app

    if not _model_exists_locally():
        raise RuntimeError(
            f"InsightFace model not found at {MODEL_BASE_PATH}/models/{MODEL_NAME}. "
            "Make sure the Dockerfile COPYs the model weights into ${LAMBDA_TASK_ROOT}/insightface/models."
        )

    # Imported lazily: insightface pulls in matplotlib/onnxruntime, which is slow
    # enough to blow the 10s init phase on a cold start.
    from insightface.app import FaceAnalysis

    _face_app = FaceAnalysis(
        name=MODEL_NAME,
        root=MODEL_BASE_PATH,
        providers=["CPUExecutionProvider"],
        # Only detection + recognition are used; skipping the landmark and
        # gender/age models cuts cold-start time and memory substantially.
        allowed_modules=["detection", "recognition"],
    )
    _face_app.prepare(ctx_id=-1, det_thresh=0.6)
    return _face_app


def get_face_embeddings(img):
    """Detect all faces in img and return a list of (face, normalized_embedding)."""
    model = get_model()
    faces = model.get(img)
    results = []
    for face in faces:
        embedding = face.embedding.astype(np.float32)
        embedding = embedding / np.linalg.norm(embedding)
        results.append((face, embedding))
    return results


def cosine_similarity(a, b):
    """Dot product of two already-normalized embeddings."""
    return float(np.dot(a, b))
