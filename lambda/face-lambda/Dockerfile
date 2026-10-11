# Build context is this directory, e.g.:
#   docker build -t face-lambda .
#
# One image, two Lambda functions. Each function picks its handler through
# image_config.command in Terraform:
#   processor.lambda_handler  (SQS-triggered: photo -> face embeddings -> Postgres/pgvector)
#   search.lambda_handler     (API-triggered: selfie -> match -> deliver + delete)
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

# Shared helpers (face engine, S3 and Postgres clients)
COPY common ./common

# Model weights baked into the image, used to run face detection/embedding.
# Not under /tmp: Lambda mounts its own empty /tmp at runtime, hiding image contents there.
COPY models/insightface ${LAMBDA_TASK_ROOT}/insightface/models/buffalo_l

# Function code
COPY processor.py search.py ./

ENV MPLCONFIGDIR=/tmp/matplotlib

# Default handler; the search function overrides it in Terraform.
CMD ["processor.lambda_handler"]
