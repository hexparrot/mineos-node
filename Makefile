REGISTRY_NAME := docker.io/
REPOSITORY_NAME := greggee/
IMAGE_NAME := mineos
IMAGE := $(REGISTRY_NAME)$(REPOSITORY_NAME)$(IMAGE_NAME)
TAG := :latest
APP_VERSION := $(shell awk -F '"' '$$2 == "version" { print $$4; exit }' package.json)
#PLATFORMS := linux/arm64
PLATFORMS := linux/amd64,linux/arm64

.PHONY: getcommitid
all: build

getcommitid: 
	$(eval COMMITID = $(shell git log -1 --pretty=format:"%H"))

build: getcommitid
	@docker build -t $(IMAGE):$(COMMITID) -t $(IMAGE)$(TAG) -t $(IMAGE):$(APP_VERSION) -f Dockerfile .

publishcommit: build
	docker push $(IMAGE):$(COMMITID)

publish: build
	docker push $(IMAGE)$(TAG)
	docker push $(IMAGE):$(APP_VERSION)
ifdef BUILD_TAG
	docker push $(IMAGE)$(BUILD_TAG)
endif
	docker push $(IMAGE):$(COMMITID)

build-multiarch: getcommitid
	@docker buildx build --platform $(PLATFORMS) --tag $(IMAGE):$(COMMITID) --tag $(IMAGE)$(TAG) --tag $(IMAGE):$(APP_VERSION) -f Dockerfile .

publish-multiarch: build-multiarch
	docker buildx build --push --platform $(PLATFORMS) --tag $(IMAGE):$(COMMITID) --tag $(IMAGE)$(TAG) --tag $(IMAGE):$(APP_VERSION) -f Dockerfile .

clean-multiarch:
	docker buildx prune -f


