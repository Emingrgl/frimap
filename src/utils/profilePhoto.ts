import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/**
 * Galeriden veya kameradan profil fotoğrafı seçer, 200x200 JPEG'e küçültüp
 * Firestore'da güvenle saklanabilecek data URI döndürür. İptal edilirse null döner.
 */
export async function pickAndCompressProfilePhoto(
  source: 'library' | 'camera',
): Promise<string | null> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new Error('Kamera kullanmak için izin vermen gerekiyor.');
    }
  } else {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      throw new Error('Fotoğraf seçmek için galeri erişim izni vermen gerekiyor.');
    }
  }

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  };

  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

  if (result.canceled || !result.assets[0]?.uri) {
    return null;
  }

  const manipulated = await ImageManipulator.manipulateAsync(
    result.assets[0].uri,
    [{ resize: { width: 200, height: 200 } }],
    {
      compress: 0.65,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    },
  );

  if (!manipulated.base64) {
    throw new Error('Fotoğraf işlenemedi. Başka bir görsel dene.');
  }

  const dataUri = `data:image/jpeg;base64,${manipulated.base64}`;
  if (dataUri.length > 140_000) {
    throw new Error('Seçilen fotoğraf boyutu çok büyük. Lütfen başka bir fotoğraf seç.');
  }

  return dataUri;
}
