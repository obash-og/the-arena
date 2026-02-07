import { useState, useMemo, useCallback } from "react";
import Modal from "../shared/Modal";
import Button from "../shared/Button";
import TextPostTab from "./TextPostTab";
import ImagePostTab from "./ImagePostTab";
import VideoPostTab from "./VideoPostTab";
import usePostCreation from "../../hooks/usePostCreation";
import { useFeed } from "../../contexts/FeedContext";

const CreatePostModal = ({ isOpen, onClose, onPostCreated, defaultCommunity }) => {
  const [activeTab, setActiveTab] = useState("text");
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const { createPost, loading } = usePostCreation();
  const { addPost, refreshFeed } = useFeed();

  // Text post state
  const [textContent, setTextContent] = useState("");

  // Image post state
  const [imageCaption, setImageCaption] = useState("");
  const [image, setImage] = useState(null);

  // Video post state
  const [videoUrl, setVideoUrl] = useState("");
  const [videoCaption, setVideoCaption] = useState("");

  // Common state
  const [selectedLeagues, setSelectedLeagues] = useState([]);
  const [community, setCommunity] = useState(defaultCommunity || null);

  const tabs = [
    { id: "text", label: "Text", icon: "📝" },
    { id: "image", label: "Image", icon: "🖼️" },
    { id: "video", label: "Video", icon: "🎥" },
  ];

  const resetForm = useCallback(() => {
    setActiveTab("text");
    setTextContent("");
    setImageCaption("");
    setImage(null);
    setVideoUrl("");
    setVideoCaption("");
    setSelectedLeagues([]);
    setCommunity(defaultCommunity || null);
  }, [defaultCommunity]);

  const handleClose = useCallback(() => {
    if (!loading) {
      resetForm();
      onClose();
    }
  }, [loading, resetForm, onClose]);

  const isPostValid = useMemo(() => {
    if (activeTab === "text") {
      return textContent.trim().length > 0;
    } else if (activeTab === "image") {
      return image !== null;
    } else if (activeTab === "video") {
      return videoUrl.trim().length > 0;
    }
    return false;
  }, [activeTab, textContent, image, videoUrl]);

  const handleSubmit = async () => {
    if (!isPostValid) {
      setErrorMessage("Please complete all required fields");
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");

    try {
      // Prepare post data
      const postData = {
        post_type: activeTab,
        league_tags: selectedLeagues,
      };

      // Add community if specified
      if (community) {
        postData.community = community;
      }

      if (activeTab === "text") {
        postData.content = textContent;
      } else if (activeTab === "image") {
        postData.content = imageCaption;
        postData.image = image;
      } else if (activeTab === "video") {
        postData.content = videoCaption;
        postData.video_url = videoUrl;
      }

      // Create post via API
      const result = await createPost(postData);

      if (result.success) {
        // Show success message
        setSuccessMessage("Post created successfully!");

        // Call callback if provided (parent will handle adding to feed)
        if (onPostCreated) {
          onPostCreated(result.data);
        }

        // Reset and close after short delay
        setTimeout(() => {
          resetForm();
          setSuccessMessage("");
          onClose();
        }, 1000);
      } else {
        setErrorMessage(result.error || "Failed to create post");
      }
    } catch (error) {
      console.error("Failed to create post:", error);
      setErrorMessage("An unexpected error occurred");
    }
  };

  const isSubmitDisabled = !isPostValid || loading;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create Post" size="lg">
      <div className="space-y-4">
        {/* Tabs */}
        <div className="flex border-b border-border-light dark:border-border-dark">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? "text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="min-h-[300px]">
          {activeTab === "text" && (
            <TextPostTab
              key="text-tab"
              content={textContent}
              setContent={setTextContent}
              selectedLeagues={selectedLeagues}
              setSelectedLeagues={setSelectedLeagues}
            />
          )}

          {activeTab === "image" && (
            <ImagePostTab
              caption={imageCaption}
              setCaption={setImageCaption}
              image={image}
              setImage={setImage}
              selectedLeagues={selectedLeagues}
              setSelectedLeagues={setSelectedLeagues}
            />
          )}

          {activeTab === "video" && (
            <VideoPostTab
              videoUrl={videoUrl}
              setVideoUrl={setVideoUrl}
              caption={videoCaption}
              setCaption={setVideoCaption}
              selectedLeagues={selectedLeagues}
              setSelectedLeagues={setSelectedLeagues}
            />
          )}
        </div>

        {/* Success/Error Messages */}
        {successMessage && (
          <div className="p-3 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 text-sm">
            {successMessage}
          </div>
        )}

        {errorMessage && (
          <div className="p-3 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 text-sm">
            {errorMessage}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-border-light dark:border-border-dark">
          <Button variant="secondary" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={isSubmitDisabled}
          >
            {loading ? "Posting..." : "Post"}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default CreatePostModal;
