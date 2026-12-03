import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';

/**
 * Open native system document picker for PDF, DOC, or Images
 */
export async function pickDocument(types = ['application/pdf', 'image/*']) {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: types,
      copyToCacheDirectory: true,
      multiple: false,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const file = result.assets[0];
      return {
        success: true,
        name: file.name || 'document.pdf',
        uri: file.uri,
        size: file.size ? `${(file.size / 1024).toFixed(1)} KB` : 'Unknown size',
        mimeType: file.mimeType || 'application/pdf',
      };
    }
    return { success: false, canceled: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Open native system photo library to pick an image
 */
export async function pickImage() {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const image = result.assets[0];
      return {
        success: true,
        uri: image.uri,
        name: image.fileName || `photo_${Date.now()}.jpg`,
        size: image.fileSize ? `${(image.fileSize / 1024).toFixed(1)} KB` : 'Standard',
      };
    }
    return { success: false, canceled: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
