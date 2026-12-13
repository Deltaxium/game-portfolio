import Phaser from 'phaser';

export function configureMainCamera(
  camera: Phaser.Cameras.Scene2D.Camera,
  width: number,
  height: number,
): void {
  camera.setBounds(0, 0, width, height);
  camera.centerOn(width / 2, height / 2);
}
