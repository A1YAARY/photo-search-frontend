# Build context is this directory, e.g.:
#   docker build -t photo-processor .
# This base image bundles the AWS Lambda Runtime Interface Client (RIC).
FROM public.ecr.aws/lambda/python:3.10

RUN yum install -y \
    gcc \
    gcc-c++ \
    make \
    python3-devel \
    mesa-libGL \
    glib2 \
    && yum clean all

COPY requirements.txt .
RUN pip install --upgrade pip
RUN pip install --no-cache-dir --prefer-binary -r requirements.txt

# Shared helpers (face engine, S3/DynamoDB clients)
COPY common ./common

# Model weights baked into the image, used to run face detection/embedding
# on photos uploaded to the photos bucket.
# Not under /tmp: Lambda mounts its own empty /tmp at runtime, hiding image contents there.
COPY models/insightface ${LAMBDA_TASK_ROOT}/insightface/models/buffalo_l

# Function code
COPY app.py .

ENV MPLCONFIGDIR=/tmp/matplotlib

CMD ["app.lambda_handler"]
