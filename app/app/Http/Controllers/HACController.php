<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class HACController extends Controller
{

    public function index()
    {
        $hacs = DB::table('hacs')->orderBy('id', 'DESC')->get();
        return view('hac.index', compact('hacs'));
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|unique:hacs,name'
        ]);

        DB::table('hacs')->insert([
            'name'       => $request->name,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return redirect()->route('hacs.index')->with('success', 'HAC name added successfully.');
    }

    public function edit($id)
    {
        $hac = DB::table('hacs')->where('id', $id)->first();
        return view('hac.edit', compact('hac'));
    }

    public function update(Request $request, $id)
    {
        $request->validate([
            'name' => 'required|unique:hacs,name,' . $id
        ]);

        DB::table('hacs')->where('id', $id)->update([
            'name'       => $request->name,
            'updated_at' => now(),
        ]);

        return redirect()->route('hacs.index')->with('success', 'HAC name updated successfully.');
    }

    public function destroy($id)
    {
        DB::table('hacs')->where('id', $id)->delete();

        return redirect()->route('hacs.index')->with('success', 'HAC name deleted successfully.');
    }
}
