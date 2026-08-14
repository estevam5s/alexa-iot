// No Windows, um binário de janela não deve abrir um console atrás dela.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    alexaiot_lib::run()
}
