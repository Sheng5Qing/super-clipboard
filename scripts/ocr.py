"""Windows OCR via WinRT. Called by the Electron main process."""
import sys
import asyncio
import os


def run_ocr(image_path: str) -> str:
    from winrt.windows.media.ocr import OcrEngine
    from winrt.windows.graphics.imaging import BitmapDecoder
    from winrt.windows.storage import StorageFile, FileAccessMode

    async def _ocr():
        file = await StorageFile.get_file_from_path_async(image_path)
        stream = await file.open_async(FileAccessMode.READ)
        try:
            decoder = await BitmapDecoder.create_async(stream)
            bitmap = await decoder.get_software_bitmap_async()
            engine = OcrEngine.try_create_from_user_profile_languages()
            if not engine:
                return ""
            result = await engine.recognize_async(bitmap)
            return result.text
        finally:
            stream.close()

    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(_ocr())
    finally:
        loop.close()


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("", end="")
        sys.exit(0)

    path = sys.argv[1]
    if not os.path.exists(path):
        print("", end="")
        sys.exit(0)

    try:
        text = run_ocr(path)
        print(text, end="")
    except Exception as e:
        print("", end="")
